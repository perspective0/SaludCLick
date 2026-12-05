'use client';

import { FormEvent, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DoctorShell from '@/components/DoctorShell';
import { doctorAPI } from '@/utils/api';
import { dominicanHealthInsurers } from '@/utils/dominicanInsurance';
import { BadgeDollarSign, Building2, Camera, Clock, Eye, FileText, Save, ShieldCheck, Star, Trash2, Upload, Video } from 'lucide-react';
import { useI18n } from '@/i18n';
import { maskDominicanId, maskPhone } from '@/utils/inputMasks';

const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
const defaultAvailability = dayNames.map((_, index) => ({
  dayOfWeek: index,
  startTime: '08:00',
  endTime: '17:00',
  isBreak: false,
  enabled: index < 5,
  healthCenterId: '',
}));

function cleanTime(value?: string) {
  return value ? value.slice(0, 5) : '08:00';
}

function timeToMinutes(value?: string) {
  const match = String(value || '').match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function findAvailabilityConflict(slots: any[], centers: any[]) {
  const activeSlots = slots
    .filter((slot) => slot.enabled)
    .map((slot) => ({
      ...slot,
      startMinutes: timeToMinutes(slot.startTime),
      endMinutes: timeToMinutes(slot.endTime),
      healthCenterId: slot.healthCenterId || '',
    }));

  for (const slot of activeSlots) {
    if (slot.startMinutes === null || slot.endMinutes === null || slot.startMinutes >= slot.endMinutes) {
      return 'Cada horario debe tener una hora de inicio menor que la hora de cierre.';
    }
  }

  for (let index = 0; index < activeSlots.length; index += 1) {
    const current = activeSlots[index];
    for (let nextIndex = index + 1; nextIndex < activeSlots.length; nextIndex += 1) {
      const next = activeSlots[nextIndex];
      if (current.dayOfWeek !== next.dayOfWeek) continue;
      if (current.healthCenterId === next.healthCenterId) continue;
      const overlaps = current.startMinutes < next.endMinutes && next.startMinutes < current.endMinutes;
      if (!overlaps) continue;

      const currentCenter = centers.find((center) => center.id === current.healthCenterId)?.name || 'un centro';
      const nextCenter = centers.find((center) => center.id === next.healthCenterId)?.name || 'otro centro';
      return `Hay un choque el ${dayNames[current.dayOfWeek]}: ${current.startTime}-${current.endTime} en ${currentCenter} se cruza con ${next.startTime}-${next.endTime} en ${nextCenter}.`;
    }
  }

  return '';
}

function buildDefaultAvailability(healthCenterId = '') {
  return defaultAvailability.map((day) => ({ ...day, healthCenterId }));
}

const DOCUMENT_IMAGE_MAX_SIDE = 1400;
const DOCUMENT_IMAGE_TARGET_BYTES = 500 * 1024;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

/**
 * Los documentos viajan como data URL dentro del JSON del perfil. Comprimirlos
 * en el navegador evita superar el limite de tamano del proxy (413) y mantiene
 * el cuerpo de la peticion liviano.
 */
async function prepareDocumentImage(file: File): Promise<string> {
  const original = await blobToDataUrl(file);
  if (file.size <= DOCUMENT_IMAGE_TARGET_BYTES) return original;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, DOCUMENT_IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close?.();
      return original;
    }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    let quality = 0.82;
    let blob = await canvasToJpegBlob(canvas, quality);
    while (blob && blob.size > DOCUMENT_IMAGE_TARGET_BYTES && quality > 0.5) {
      quality = Math.max(0.5, quality - 0.12);
      blob = await canvasToJpegBlob(canvas, quality);
    }

    if (!blob || blob.size >= file.size) return original;
    return await blobToDataUrl(blob);
  } catch {
    return original;
  }
}

export default function DoctorProfilePage() {
  const { locale } = useI18n();
  const en = locale === 'en';
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [healthCenters, setHealthCenters] = useState<any[]>([]);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [sealUploading, setSealUploading] = useState(false);
  const [form, setForm] = useState({
    bio: '',
    consultationPrice: '',
    insuredConsultationPrice: '',
    yearsExperience: '',
    avatar: '',
    prescriptionLogo: '',
    prescriptionSeal: '',
    specialtiesText: '',
    acceptedInsurances: [] as string[],
    healthCenterId: '',
    selectedHealthCenterIds: [] as string[],
    healthCenterMode: 'existing',
    newHealthCenterName: '',
    newHealthCenterAddress: '',
    newHealthCenterCity: '',
    newHealthCenterPhone: '',
    newHealthCenterEmail: '',
    phone: '',
    exequatur: '',
    documentNumber: '',
    idFrontImage: '',
    idBackImage: '',
    exequaturImage: '',
    specialtyProofImage: '',
    hasIdFrontImage: false,
    hasIdBackImage: false,
    hasExequaturImage: false,
    hasSpecialtyProofImage: false,
  });
  const [settings, setSettings] = useState({
    consultationDuration: '30',
    teleconsultation: false,
    vacationMode: false,
  });
  const [availability, setAvailability] = useState(buildDefaultAvailability());
  const [scheduleHealthCenterId, setScheduleHealthCenterId] = useState('');
  const [profileTab, setProfileTab] = useState<'all' | 'general' | 'verification' | 'schedule' | 'settings'>('all');

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      setLoading(false);
      return;
    }
    const parsed = JSON.parse(stored);
    setUser(parsed);
    loadProfile(parsed.id);
    loadHealthCenters();
  }, []);

  const loadHealthCenters = async () => {
    try {
      const response = await doctorAPI.listHealthCenters();
      setHealthCenters(response?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadProfile = async (doctorId: string, options: { throwOnError?: boolean } = {}) => {
    setLoading(true);
    setError('');
    try {
      const response = await doctorAPI.getById(doctorId);
      const data = response?.data || null;
      const assignedCenters = Array.isArray(data?.health_centers) ? data.health_centers : [];
      const selectedHealthCenterIds = assignedCenters.length
        ? assignedCenters.map((center: any) => center.id).filter(Boolean)
        : data?.health_center_id
          ? [data.health_center_id]
          : [];
      setProfile(data);
      setForm({
        bio: data?.bio || '',
        consultationPrice: data?.consultation_price ? String(data.consultation_price) : '',
        insuredConsultationPrice: data?.insured_consultation_price ? String(data.insured_consultation_price) : '',
        yearsExperience: data?.years_experience ? String(data.years_experience) : '',
        avatar: data?.avatar || '',
        prescriptionLogo: data?.prescription_logo || '',
        prescriptionSeal: data?.prescription_seal || '',
        specialtiesText: Array.isArray(data?.specialties) ? data.specialties.join(', ') : '',
        acceptedInsurances: Array.isArray(data?.accepted_insurances) ? data.accepted_insurances : [],
        healthCenterId: data?.health_center_id || '',
        selectedHealthCenterIds,
        healthCenterMode: 'existing',
        newHealthCenterName: '',
        newHealthCenterAddress: '',
        newHealthCenterCity: '',
        newHealthCenterPhone: '',
        newHealthCenterEmail: '',
        phone: data?.phone || '',
        exequatur: data?.license_number || '',
        documentNumber: maskDominicanId(data?.document_number || ''),
        idFrontImage: '',
        idBackImage: '',
        exequaturImage: '',
        specialtyProofImage: '',
        hasIdFrontImage: Boolean(data?.has_id_front_image),
        hasIdBackImage: Boolean(data?.has_id_back_image),
        hasExequaturImage: Boolean(data?.has_exequatur_image),
        hasSpecialtyProofImage: Boolean(data?.has_specialty_proof_image),
      });
      setScheduleHealthCenterId(data?.health_center_id || selectedHealthCenterIds[0] || '');
      setSettings({
        consultationDuration: data?.consultation_duration ? String(data.consultation_duration) : '30',
        teleconsultation: Boolean(data?.teleconsultation_enabled),
        vacationMode: Boolean(data?.vacation_mode),
      });
      window.dispatchEvent(new Event('saludclick:content-change'));
      const saved = Array.isArray(data?.availability) ? data.availability : [];
      if (saved.length) {
        const normalizedSaved = saved
          .filter((slot: any) => !slot.is_break)
          .map((slot: any) => ({
            dayOfWeek: Number(slot.day_of_week),
            startTime: cleanTime(slot.start_time),
            endTime: cleanTime(slot.end_time),
            isBreak: false,
            enabled: true,
            healthCenterId: slot.health_center_id || data?.health_center_id || selectedHealthCenterIds[0] || '',
          }));
        setAvailability(normalizedSaved);
      } else {
        setAvailability(buildDefaultAvailability(data?.health_center_id || selectedHealthCenterIds[0] || ''));
      }
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar el perfil profesional.');
      if (options.throwOnError) {
        throw err;
      }
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.id) return;

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const activeAvailability = availability.filter((slot) => slot.enabled);
      const scheduleConflict = findAvailabilityConflict(activeAvailability, healthCenters);
      if (scheduleConflict) {
        setError(scheduleConflict);
        setSaving(false);
        return;
      }

      await doctorAPI.update(user.id, {
        bio: form.bio,
        consultationPrice: Number(form.consultationPrice || 0),
        insuredConsultationPrice: form.insuredConsultationPrice ? Number(form.insuredConsultationPrice) : null,
        yearsExperience: Number(form.yearsExperience || 0),
        consultationDuration: Number(settings.consultationDuration || 30),
        teleconsultationEnabled: settings.teleconsultation,
        vacationMode: settings.vacationMode,
        phone: form.phone.trim(),
        exequatur: form.exequatur.trim(),
        avatar: form.avatar.trim(),
        prescriptionLogo: form.prescriptionLogo.trim(),
        prescriptionSeal: form.prescriptionSeal.trim(),
        documentNumber: form.documentNumber.trim(),
        idFrontImage: form.idFrontImage || undefined,
        idBackImage: form.idBackImage || undefined,
        exequaturImage: form.exequaturImage || undefined,
        specialtyProofImage: form.specialtyProofImage || undefined,
        healthCenterId: form.healthCenterMode === 'existing'
          ? form.healthCenterId || form.selectedHealthCenterIds[0]
          : undefined,
        healthCenterIds: form.selectedHealthCenterIds,
        newHealthCenter: form.healthCenterMode === 'new'
          ? {
              name: form.newHealthCenterName,
              address: form.newHealthCenterAddress,
              city: form.newHealthCenterCity,
              phone: form.newHealthCenterPhone,
              email: form.newHealthCenterEmail,
            }
          : undefined,
        specialties: form.specialtiesText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        acceptedInsurances: form.acceptedInsurances,
        availability: activeAvailability
          .map((slot) => ({
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            healthCenterId: slot.healthCenterId || form.healthCenterId || form.selectedHealthCenterIds[0] || null,
            isBreak: false,
          })),
      });
      await loadProfile(user.id, { throwOnError: true });
      setSuccess('Configuración profesional actualizada correctamente.');
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (file?: File) => {
    if (!file || !user?.id) return;
    setAvatarUploading(true);
    setError('');
    setSuccess('');
    try {
      const response = await doctorAPI.uploadAvatar(user.id, file);
      const avatar = response.data.avatar;
      setForm({ ...form, avatar: response.data.avatar });
      const nextUser = { ...user, avatar };
      setUser(nextUser);
      localStorage.setItem('user', JSON.stringify(nextUser));
      await loadProfile(user.id, { throwOnError: true });
      setSuccess('Foto de perfil actualizada.');
    } catch (err: any) {
      setError(err?.message || 'No se pudo subir la foto.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const uploadPrescriptionLogo = async (file?: File) => {
    if (!file || !user?.id) return;
    setLogoUploading(true);
    setError('');
    setSuccess('');
    try {
      const response = await doctorAPI.uploadPrescriptionLogo(user.id, file);
      const prescriptionLogo = response.data.prescriptionLogo || response.data.prescription_logo;
      setForm((current) => ({ ...current, prescriptionLogo }));
      await loadProfile(user.id, { throwOnError: true });
      setSuccess('Logo de recetas actualizado.');
    } catch (err: any) {
      setError(err?.message || 'No se pudo subir el logo de recetas.');
    } finally {
      setLogoUploading(false);
    }
  };

  const uploadPrescriptionSeal = async (file?: File) => {
    if (!file || !user?.id) return;
    setSealUploading(true);
    setError('');
    setSuccess('');
    try {
      const response = await doctorAPI.uploadPrescriptionSeal(user.id, file);
      const prescriptionSeal = response.data.prescriptionSeal || response.data.prescription_seal;
      setForm((current) => ({ ...current, prescriptionSeal }));
      await loadProfile(user.id, { throwOnError: true });
      setSuccess('Sello de recetas actualizado.');
    } catch (err: any) {
      setError(err?.message || 'No se pudo subir el sello de recetas.');
    } finally {
      setSealUploading(false);
    }
  };

  const handleDocumentFile = async (
    field: 'idFrontImage' | 'idBackImage' | 'exequaturImage' | 'specialtyProofImage',
    file?: File
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten imagenes para los documentos.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Cada documento debe pesar 4MB o menos.');
      return;
    }

    setError('');
    try {
      const dataUrl = await prepareDocumentImage(file);
      setForm((current) => ({ ...current, [field]: dataUrl }));
    } catch {
      setError('No se pudo procesar la imagen. Intenta con otro archivo.');
    }
  };

  const isGeneralDoctor = /medicina\s+general|m[eé]dico\s+general|general\s+medicine|general\s+practitioner/i.test(form.specialtiesText);
  const requiresSpecialtyProof = !isGeneralDoctor;
  const completion = getProfileCompletion(form, availability, requiresSpecialtyProof);
  const documentsComplete = Boolean(
    form.documentNumber.trim() &&
    (form.hasIdFrontImage || form.idFrontImage) &&
    (form.hasIdBackImage || form.idBackImage) &&
    (form.hasExequaturImage || form.exequaturImage) &&
    (!requiresSpecialtyProof || form.hasSpecialtyProofImage || form.specialtyProofImage)
  );
  const pendingItems = [
    !form.phone.trim() && (en ? 'Phone number' : 'Teléfono'),
    !form.exequatur.trim() && (en ? 'Professional license number' : 'Número de exequátur'),
    !form.specialtiesText.trim() && (en ? 'Specialty' : 'Especialidad'),
    !form.bio.trim() && (en ? 'Professional biography' : 'Biografía profesional'),
    !form.avatar && (en ? 'Profile photo' : 'Foto de perfil'),
    !form.selectedHealthCenterIds.length && (en ? 'Consultation center' : 'Consultorio o centro'),
    !availability.some((slot) => slot.enabled) && (en ? 'Availability' : 'Horarios de atención'),
    !form.documentNumber.trim() && (en ? 'Identity document number' : 'Número de documento'),
    !(form.hasIdFrontImage || form.idFrontImage) && (en ? 'Front ID document' : 'Cédula frontal'),
    !(form.hasIdBackImage || form.idBackImage) && (en ? 'Back ID document' : 'Cédula reverso'),
    !(form.hasExequaturImage || form.exequaturImage) && (en ? 'Professional license document' : 'Documento de exequátur'),
    requiresSpecialtyProof && !(form.hasSpecialtyProofImage || form.specialtyProofImage) && (en ? 'Specialty proof' : 'Soporte de especialidad'),
  ].filter(Boolean) as string[];
  const assignedCenters = Array.isArray(profile?.health_centers) ? profile.health_centers : [];
  const assignedCenterLabel = assignedCenters.length
    ? assignedCenters.map((center: any) => `${center.name}${center.city ? ` · ${center.city}` : ''}`).join(', ')
    : `${profile?.health_center_name || 'No asignado'}${profile?.city ? ` · ${profile.city}` : ''}`;

  const toggleHealthCenter = (centerId: string) => {
    setForm((current) => {
      const exists = current.selectedHealthCenterIds.includes(centerId);
      const selectedHealthCenterIds = exists
        ? current.selectedHealthCenterIds.filter((id) => id !== centerId)
        : [...current.selectedHealthCenterIds, centerId];
      const healthCenterId = current.healthCenterId && selectedHealthCenterIds.includes(current.healthCenterId)
        ? current.healthCenterId
        : selectedHealthCenterIds[0] || '';

      if (!scheduleHealthCenterId || scheduleHealthCenterId === centerId) {
        setScheduleHealthCenterId(healthCenterId);
      }

      return { ...current, selectedHealthCenterIds, healthCenterId };
    });
  };

  const activeScheduleCenterId = scheduleHealthCenterId || form.healthCenterId || form.selectedHealthCenterIds[0] || '';
  const scheduleCenters = healthCenters.filter((center) => form.selectedHealthCenterIds.includes(center.id));
  const availabilityForActiveCenter = buildDefaultAvailability(activeScheduleCenterId).map((day) => {
    const match = availability.find((slot) =>
      Number(slot.dayOfWeek) === day.dayOfWeek &&
      (slot.healthCenterId || activeScheduleCenterId) === activeScheduleCenterId
    );
    return match || { ...day, enabled: false };
  });

  const updateAvailabilityForActiveCenter = (dayOfWeek: number, updates: any) => {
    if (!activeScheduleCenterId) return;
    setAvailability((current) => {
      const index = current.findIndex((slot) =>
        Number(slot.dayOfWeek) === dayOfWeek &&
        (slot.healthCenterId || activeScheduleCenterId) === activeScheduleCenterId
      );

      if (index >= 0) {
        const next = [...current];
        next[index] = { ...next[index], ...updates, healthCenterId: activeScheduleCenterId };
        return next;
      }

      return [
        ...current,
        {
          ...buildDefaultAvailability(activeScheduleCenterId).find((day) => day.dayOfWeek === dayOfWeek),
          ...updates,
          dayOfWeek,
          healthCenterId: activeScheduleCenterId,
        },
      ];
    });
  };

  return (
    <ProtectedRoute requiredRole="doctor">
      <DoctorShell title={en ? 'Professional profile' : 'Perfil profesional'} subtitle={en ? 'Information visible to patients and the administrative team' : 'Información visible para pacientes y equipo administrativo'}>
        <div className="space-y-6">
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Metric title={assignedCenters.length > 1 ? (en ? 'Centers' : 'Centros') : (en ? 'Center' : 'Centro')} value={assignedCenters.length ? assignedCenters.length : assignedCenterLabel} icon={Building2} />
            <Metric title={en ? 'Consultation' : 'Consulta'} value={profile?.consultation_price ? `$${profile.consultation_price}` : (en ? 'No price' : 'Sin precio')} icon={BadgeDollarSign} />
            <Metric title={en ? 'Rating' : 'Valoración'} value={profile?.average_rating || (en ? 'No rating' : 'Sin valoración')} icon={Star} />
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label={en ? 'Profile sections' : 'Secciones del perfil'}>
              {[
                { id: 'all', label: en ? 'Overview' : 'Resumen', icon: Eye },
                { id: 'general', label: en ? 'Professional information' : 'Información profesional', icon: Building2 },
                { id: 'verification', label: en ? 'Verification' : 'Validación', icon: ShieldCheck },
                { id: 'schedule', label: en ? 'Availability' : 'Disponibilidad', icon: Clock },
                { id: 'settings', label: en ? 'Settings' : 'Configuración', icon: Video },
              ].map(({ id, label, icon: Icon }) => {
                const selected = profileTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setProfileTab(id as typeof profileTab)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${selected ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
            <div className="rounded-2xl bg-white border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{en ? 'Profile' : 'Perfil'} {completion}% {en ? 'complete' : 'completo'}</h2>
                  <p className="text-sm text-gray-500">{en ? 'Complete the information to improve booking conversions.' : 'Completa la información para mejorar la conversión de reservas.'}</p>
                </div>
                <Eye className="w-5 h-5 text-blue-600" />
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-blue-600" style={{ width: `${completion}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                {!form.bio && <span>Falta biografia</span>}
                {!form.specialtiesText && <span>Faltan especialidades</span>}
                {!form.avatar && <span>Falta foto</span>}
                {!availability.some((slot) => slot.enabled) && <span>Faltan horarios</span>}
                {!documentsComplete && <span>{en ? 'Documents missing' : 'Faltan documentos'}</span>}
              </div>
              {pendingItems.length > 0 && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-bold text-amber-900">{en ? 'Recommended next steps' : 'Recomendaciones para completar tu perfil'}</p>
                  <p className="mt-1 text-xs text-amber-800">{en ? 'Complete these items so the team can review your request and patients can find you.' : 'Completa estos puntos para que el equipo revise tu solicitud y los pacientes puedan encontrarte.'}</p>
                  <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-amber-900 sm:grid-cols-2">
                    {pendingItems.map((item) => <li key={item} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-500" />{item}</li>)}
                  </ul>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-gray-200 p-5">
              <p className="text-sm text-gray-500 mb-1">{en ? 'This is how patients will see you' : 'Así te verán los pacientes'}</p>
              <h2 className="font-bold text-gray-900">{profile?.first_name || user?.firstName || 'Doctor'} {profile?.last_name || user?.lastName || ''}</h2>
              <p className="text-sm text-gray-600 mt-1">{form.specialtiesText || (en ? 'Specialty pending' : 'Especialidad pendiente')}</p>
              <p className="text-sm text-gray-500 mt-3 line-clamp-3">{form.bio || (en ? 'Add a professional biography to your public profile.' : 'Agrega una biografía profesional para tu perfil público.')}</p>
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-gray-200 p-6">
            {loading ? (
              <p className="text-gray-500">Cargando perfil...</p>
            ) : (
              <form onSubmit={saveProfile} className="space-y-5">
                <div className={`grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 ${profileTab !== 'all' && profileTab !== 'general' ? 'hidden' : ''}`}>
                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
                    <div className="aspect-square rounded-2xl bg-white border border-gray-200 overflow-hidden flex items-center justify-center">
                      {form.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={form.avatar} alt="Foto de perfil" className="h-full w-full object-cover" />
                      ) : (
                        <Camera className="w-12 h-12 text-gray-300" />
                      )}
                    </div>
                    <label className="block text-sm font-semibold text-gray-700 mt-4 mb-1">{en ? 'Public photo' : 'Foto pública'}</label>
                    <label className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gray-900 px-3 text-sm font-semibold text-white hover:bg-gray-800">
                      <Upload className="w-4 h-4" />
                      {avatarUploading ? (en ? 'Uploading...' : 'Subiendo...') : (en ? 'Upload photo' : 'Subir foto')}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={avatarUploading}
                        onChange={(event) => uploadAvatar(event.target.files?.[0])}
                      />
                    </label>
                    <p className="mt-2 text-xs text-gray-500">
                      Esta imagen se mostrara en el listado de medicos, perfil publico y reservas.
                    </p>

                    <div className="mt-5 border-t border-gray-200 pt-5">
                      <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white px-4">
                        {form.prescriptionLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={form.prescriptionLogo} alt="Logo para recetas" className="max-h-20 max-w-full object-contain" />
                        ) : (
                          <FileText className="h-9 w-9 text-gray-300" />
                        )}
                      </div>
                      <label className="mt-3 block text-sm font-semibold text-gray-700">{en ? 'Prescription logo' : 'Logo para recetas'}</label>
                      <label className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                        <Upload className="w-4 h-4" />
                        {logoUploading ? (en ? 'Uploading...' : 'Subiendo...') : (en ? 'Upload logo' : 'Subir logo')}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={logoUploading}
                          onChange={(event) => uploadPrescriptionLogo(event.target.files?.[0])}
                        />
                      </label>
                      {form.prescriptionLogo && (
                        <button
                          type="button"
                          onClick={() => setForm((current) => ({ ...current, prescriptionLogo: '' }))}
                          className="mt-2 w-full rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          {en ? 'Remove logo' : 'Quitar logo'}
                        </button>
                      )}
                      <p className="mt-2 text-xs text-gray-500">
                        Se guarda en tu perfil y saldra en recetas impresas y PDF.
                      </p>
                    </div>

                    <div className="mt-5 border-t border-gray-200 pt-5">
                      <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white px-4">
                        {form.prescriptionSeal ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={form.prescriptionSeal} alt="Sello para recetas" className="max-h-20 max-w-full object-contain" />
                        ) : (
                          <FileText className="h-9 w-9 text-gray-300" />
                        )}
                      </div>
                      <label className="mt-3 block text-sm font-semibold text-gray-700">{en ? 'Seal for prescriptions and orders' : 'Sello para recetas y órdenes'}</label>
                      <label className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                        <Upload className="w-4 h-4" />
                        {sealUploading ? (en ? 'Uploading...' : 'Subiendo...') : (en ? 'Upload seal' : 'Subir sello')}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={sealUploading}
                          onChange={(event) => uploadPrescriptionSeal(event.target.files?.[0])}
                        />
                      </label>
                      {form.prescriptionSeal && (
                        <button
                          type="button"
                          onClick={() => setForm((current) => ({ ...current, prescriptionSeal: '' }))}
                          className="mt-2 w-full rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          {en ? 'Remove seal' : 'Quitar sello'}
                        </button>
                      )}
                      <p className="mt-2 text-xs text-gray-500">
                        Si no se sube una imagen, el documento mostrara el espacio de sello vacio.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label>
                      <span className="block text-sm font-semibold text-gray-700 mb-1">{en ? 'Phone number' : 'Teléfono'}</span>
                      <input value={form.phone} onChange={(event) => setForm({ ...form, phone: maskPhone(event.target.value) })} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm" placeholder="809-555-5555" />
                    </label>
                    <label>
                      <span className="block text-sm font-semibold text-gray-700 mb-1">{en ? 'Professional license number' : 'Número de exequátur'}</span>
                      <input value={form.exequatur} onChange={(event) => setForm({ ...form, exequatur: event.target.value })} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm" placeholder="Ej: 12345" />
                    </label>
                    </div>

                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 space-y-3">
                      <p className="text-sm font-semibold text-blue-900">{en ? 'Health centers/clinics where you work' : 'Centros/clínicas donde trabajas'}</p>
                      <p className="text-sm text-blue-700 mt-1">
                        {assignedCenterLabel}
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {healthCenters.map((center) => (
                          <label key={center.id} className="flex items-start gap-3 rounded-xl bg-white px-3 py-2 text-sm text-blue-950 shadow-sm">
                            <input
                              type="checkbox"
                              checked={form.selectedHealthCenterIds.includes(center.id)}
                              onChange={() => toggleHealthCenter(center.id)}
                              className="mt-1 h-4 w-4 rounded border-blue-200 text-blue-600 focus:ring-blue-500"
                            />
                            <span>
                              <span className="block font-semibold">{center.name}</span>
                              <span className="block text-xs text-blue-600">{center.city || (en ? 'City not provided' : 'Ciudad no indicada')}{center.address ? ` · ${center.address}` : ''}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                      {form.selectedHealthCenterIds.length > 1 && (
                        <label>
                          <span className="mb-1 block text-xs font-semibold text-blue-900">{en ? 'Primary center' : 'Centro principal'}</span>
                          <select
                            value={form.healthCenterId}
                              onChange={(event) => {
                                setForm({ ...form, healthCenterId: event.target.value });
                                setScheduleHealthCenterId(event.target.value);
                              }}
                            className="h-10 w-full rounded-xl border border-blue-100 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {healthCenters
                              .filter((center) => form.selectedHealthCenterIds.includes(center.id))
                              .map((center) => (
                                <option key={center.id} value={center.id}>{center.name} · {center.city}</option>
                              ))}
                          </select>
                        </label>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
                        <select
                          value={form.healthCenterMode === 'new' ? 'new' : ''}
                          onChange={(event) => {
                            const value = event.target.value;
                            setForm({ ...form, healthCenterMode: value === 'new' ? 'new' : 'existing' });
                          }}
                          className="h-11 rounded-xl border border-blue-100 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">{en ? 'Add another center' : 'Agregar otro centro'}</option>
                          <option value="new">{en ? 'My center is not listed' : 'Mi centro no aparece'}</option>
                        </select>
                      </div>
                      {form.healthCenterMode === 'new' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input value={form.newHealthCenterName} onChange={(event) => setForm({ ...form, newHealthCenterName: event.target.value })} className="h-10 rounded-xl border border-blue-100 px-3 text-sm" placeholder={en ? 'Center name' : 'Nombre del centro'} />
                          <input value={form.newHealthCenterCity} onChange={(event) => setForm({ ...form, newHealthCenterCity: event.target.value })} className="h-10 rounded-xl border border-blue-100 px-3 text-sm" placeholder={en ? 'City' : 'Ciudad'} />
                          <input value={form.newHealthCenterAddress} onChange={(event) => setForm({ ...form, newHealthCenterAddress: event.target.value })} className="h-10 rounded-xl border border-blue-100 px-3 text-sm" placeholder={en ? 'Address' : 'Dirección'} />
                          <input value={form.newHealthCenterPhone} onChange={(event) => setForm({ ...form, newHealthCenterPhone: maskPhone(event.target.value) })} className="h-10 rounded-xl border border-blue-100 px-3 text-sm" placeholder={en ? 'Phone' : 'Teléfono'} />
                          <input value={form.newHealthCenterEmail} onChange={(event) => setForm({ ...form, newHealthCenterEmail: event.target.value })} className="h-10 rounded-xl border border-blue-100 px-3 text-sm md:col-span-2" placeholder={en ? 'Center email' : 'Correo del centro'} />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">{en ? 'Professional biography' : 'Biografía profesional'}</label>
                      <textarea
                        value={form.bio}
                        onChange={(event) => setForm({ ...form, bio: event.target.value })}
                        rows={6}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={en ? 'Describe your experience, clinical approach and services...' : 'Describe tu experiencia, enfoque clínico y servicios...'}
                      />
                    </div>
                  </div>
                  </div>
                </div>

                <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${profileTab !== 'all' && profileTab !== 'general' ? 'hidden' : ''}`}>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Precio de consulta</label>
                    <input
                      type="number"
                      min="0"
                      value={form.consultationPrice}
                      onChange={(event) => setForm({ ...form, consultationPrice: event.target.value })}
                      className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Años de experiencia</label>
                    <input
                      type="number"
                      min="0"
                      value={form.yearsExperience}
                      onChange={(event) => setForm({ ...form, yearsExperience: event.target.value })}
                      className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Precio con seguro</label>
                    <input
                      type="number"
                      min="0"
                      value={form.insuredConsultationPrice}
                      onChange={(event) => setForm({ ...form, insuredConsultationPrice: event.target.value })}
                      className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Opcional"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Especialidades</label>
                    <input
                      value={form.specialtiesText}
                      onChange={(event) => setForm({ ...form, specialtiesText: event.target.value })}
                      className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Cardiologia, Medicina General"
                    />
                  </div>
                </div>

                <div className={`rounded-2xl border border-emerald-100 bg-emerald-50 p-5 ${profileTab !== 'all' && profileTab !== 'general' ? 'hidden' : ''}`}>
                  <div className="mb-3">
                    <h3 className="text-base font-bold text-emerald-950">Seguros que aceptas</h3>
                    <p className="text-sm text-emerald-700">Esta información se mostrará a los pacientes antes de reservar.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dominicanHealthInsurers.map((insurer) => (
                      <label key={insurer} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-sm text-emerald-950 shadow-sm">
                        <input
                          type="checkbox"
                          checked={form.acceptedInsurances.includes(insurer)}
                          onChange={() => setForm((current) => ({
                            ...current,
                            acceptedInsurances: current.acceptedInsurances.includes(insurer)
                              ? current.acceptedInsurances.filter((value) => value !== insurer)
                              : [...current.acceptedInsurances, insurer],
                          }))}
                          className="h-4 w-4 rounded border-emerald-200 text-emerald-600 focus:ring-emerald-500"
                        />
                        {insurer}
                      </label>
                    ))}
                  </div>
                </div>

                <div className={`rounded-2xl border border-blue-100 bg-blue-50 p-5 ${profileTab !== 'all' && profileTab !== 'verification' ? 'hidden' : ''}`}>
                  <div className="mb-4 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    <div>
                    <h3 className="text-base font-bold text-blue-950">{en ? 'Verification documents' : 'Documentos de validación'}</h3>
                      <p className="text-sm text-blue-700">{en ? 'Required to complete your professional profile.' : 'Obligatorios para completar tu perfil profesional.'}</p>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-blue-950 mb-1">{en ? 'National ID or identity document' : 'Cédula o documento de identidad'}</label>
                    <input
                      value={form.documentNumber}
                      onChange={(event) => setForm({ ...form, documentNumber: maskDominicanId(event.target.value) })}
                      className="h-11 w-full rounded-xl border border-blue-100 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ej: 001-0000000-0"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <DocumentInput
                      label={en ? 'Front ID photo' : 'Foto cédula frontal'}
                      ready={form.hasIdFrontImage || Boolean(form.idFrontImage)}
                      onChange={(file) => handleDocumentFile('idFrontImage', file)}
                    />
                    <DocumentInput
                      label={en ? 'Back ID photo' : 'Foto cédula reverso'}
                      ready={form.hasIdBackImage || Boolean(form.idBackImage)}
                      onChange={(file) => handleDocumentFile('idBackImage', file)}
                    />
                    <DocumentInput
                      label={en ? 'Professional license photo or screenshot' : 'Foto o captura del exequátur'}
                      ready={form.hasExequaturImage || Boolean(form.exequaturImage)}
                      onChange={(file) => handleDocumentFile('exequaturImage', file)}
                    />
                    {requiresSpecialtyProof && (
                      <DocumentInput
                        label={en ? 'Specialty proof' : 'Soporte de especialidad'}
                        ready={form.hasSpecialtyProofImage || Boolean(form.specialtyProofImage)}
                        onChange={(file) => handleDocumentFile('specialtyProofImage', file)}
                      />
                    )}
                  </div>
                </div>

                <div className={`rounded-2xl border border-gray-200 p-5 ${profileTab !== 'all' && profileTab !== 'schedule' ? 'hidden' : ''}`}>
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <div>
                      <h3 className="text-base font-bold text-gray-900">{en ? 'Schedule by center/clinic' : 'Horario por centro/clínica'}</h3>
                      <p className="text-sm text-gray-500">{en ? 'Set days and hours for each center where you see patients.' : 'Configura días y horas para cada centro donde atiendes.'}</p>
                    </div>
                    <Clock className="w-5 h-5 text-blue-600" />
                  </div>

                  {scheduleCenters.length > 1 && (
                    <label className="mb-4 block">
                      <span className="mb-1 block text-sm font-semibold text-gray-700">{en ? 'Center for schedule editing' : 'Centro para editar horarios'}</span>
                      <select
                        value={activeScheduleCenterId}
                        onChange={(event) => setScheduleHealthCenterId(event.target.value)}
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {scheduleCenters.map((center) => (
                          <option key={center.id} value={center.id}>{center.name} · {center.city || 'Ciudad no indicada'}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="space-y-3">
                    {availabilityForActiveCenter.map((slot) => (
                      <div key={slot.dayOfWeek} className="grid grid-cols-1 md:grid-cols-[150px_1fr_auto] gap-3 rounded-xl bg-gray-50 p-3">
                        <label className="flex items-center gap-3 text-sm font-semibold text-gray-800">
                          <input
                            type="checkbox"
                            checked={slot.enabled}
                            onChange={(event) => {
                              updateAvailabilityForActiveCenter(slot.dayOfWeek, { enabled: event.target.checked });
                            }}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          {(en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : dayNames)[slot.dayOfWeek]}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="time"
                            value={slot.startTime}
                            disabled={!slot.enabled}
                            onChange={(event) => {
                              updateAvailabilityForActiveCenter(slot.dayOfWeek, { startTime: event.target.value });
                            }}
                            className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 accent-blue-600 disabled:bg-gray-100 disabled:text-gray-900 [color-scheme:light]"
                          />
                          <input
                            type="time"
                            value={slot.endTime}
                            disabled={!slot.enabled}
                            onChange={(event) => {
                              updateAvailabilityForActiveCenter(slot.dayOfWeek, { endTime: event.target.value });
                            }}
                            className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 accent-blue-600 disabled:bg-gray-100 disabled:text-gray-900 [color-scheme:light]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateAvailabilityForActiveCenter(slot.dayOfWeek, { enabled: false });
                          }}
                          className="hidden md:inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-400 hover:bg-white hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`rounded-2xl border border-gray-200 p-5 ${profileTab !== 'all' && profileTab !== 'settings' ? 'hidden' : ''}`}>
                  <div className="flex items-center gap-2 mb-4">
                    <Video className="w-5 h-5 text-blue-600" />
                    <h3 className="text-base font-bold text-gray-900">{en ? 'Professional settings' : 'Configuración profesional'}</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label>
                      <span className="block text-sm font-semibold text-gray-700 mb-1">{en ? 'Consultation duration' : 'Duración de consulta'}</span>
                      <select
                        value={settings.consultationDuration}
                        onChange={(event) => setSettings({ ...settings, consultationDuration: event.target.value })}
                        className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm"
                      >
                        <option value="20">20 {en ? 'minutes' : 'minutos'}</option>
                        <option value="30">30 {en ? 'minutes' : 'minutos'}</option>
                        <option value="45">45 {en ? 'minutes' : 'minutos'}</option>
                        <option value="60">60 {en ? 'minutes' : 'minutos'}</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                      <input type="checkbox" checked={settings.teleconsultation} onChange={(event) => setSettings({ ...settings, teleconsultation: event.target.checked })} />
                      <span>
                        <span className="block text-sm font-semibold text-gray-700">{en ? 'Telehealth' : 'Teleconsulta'}</span>
                        <span className="block text-xs text-gray-500">{en ? 'Allows patients to book virtual appointments with you.' : 'Permite que los pacientes agenden citas virtuales contigo.'}</span>
                      </span>
                    </label>
                    <label className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                      <input type="checkbox" checked={settings.vacationMode} onChange={(event) => setSettings({ ...settings, vacationMode: event.target.checked })} />
                      <span className="text-sm font-semibold text-gray-700">{en ? 'Vacation mode' : 'Modo vacaciones'}</span>
                    </label>
                  </div>
                </div>

                <button disabled={saving} className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60">
                  <Save className="w-4 h-4" />
                  {saving ? (en ? 'Saving...' : 'Guardando...') : (en ? 'Save changes' : 'Guardar cambios')}
                </button>
              </form>
            )}
          </section>
        </div>
      </DoctorShell>
    </ProtectedRoute>
  );
}

function getProfileCompletion(form: any, availability: any[], requiresSpecialtyProof = true) {
  const checks = [
    form.bio,
    form.consultationPrice,
    form.yearsExperience,
    form.avatar,
    form.specialtiesText,
    form.documentNumber &&
      (form.hasIdFrontImage || form.idFrontImage) &&
      (form.hasIdBackImage || form.idBackImage) &&
      (form.hasExequaturImage || form.exequaturImage) &&
      (!requiresSpecialtyProof || form.hasSpecialtyProofImage || form.specialtyProofImage),
    availability.some((slot) => slot.enabled),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function DocumentInput({
  label,
  ready,
  onChange,
}: {
  label: string;
  ready: boolean;
  onChange: (file?: File) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white px-3 py-3 text-sm shadow-sm">
      <span>
        <span className="block font-semibold text-blue-950">{label}</span>
        <span className={`block text-xs ${ready ? 'text-emerald-600' : 'text-blue-600'}`}>
          {ready ? 'Documento cargado' : 'Seleccionar imagen'}
        </span>
      </span>
      <span className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">
        Subir
      </span>
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => onChange(event.target.files?.[0])}
      />
    </label>
  );
}

function Metric({ title, value, icon: Icon }: { title: string; value: string | number; icon: any }) {
  return (
    <div className="rounded-2xl bg-white border border-gray-200 p-5">
      <Icon className="w-5 h-5 text-blue-600 mb-3" />
      <p className="text-lg font-bold truncate">{value}</p>
      <p className="text-sm text-gray-500">{title}</p>
    </div>
  );
}
