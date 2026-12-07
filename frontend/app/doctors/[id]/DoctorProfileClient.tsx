'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { doctorAPI, reviewAPI } from '@/utils/api';
import { formatDate } from '@/utils/helpers';
import { formatDoctorName, formatPersonName } from '@/utils/names';
import PatientShell from '@/components/PatientShell';
import PublicNavbar from '@/components/PublicNavbar';
import { useI18n } from '@/i18n';
import {
  Building2,
  CalendarCheck,
  ChevronRight,
  Clock3,
  GraduationCap,
  LogIn,
  MapPin,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';

type DoctorCenter = {
  id?: string;
  name?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  is_primary?: boolean | null;
};

export default function DoctorProfileClient({
  doctorId,
  initialDoctor = null,
  initialReviews = [],
}: {
  doctorId: string;
  initialDoctor?: any;
  initialReviews?: any[];
}) {
  const { locale } = useI18n();
  const en = locale === 'en';
  const [doctor, setDoctor] = useState<any>(initialDoctor);
  const [reviews, setReviews] = useState<any[]>(initialReviews);
  const [loading, setLoading] = useState(!initialDoctor);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing user:', error);
      }
    }
    if (!initialDoctor) {
      loadDoctor();
    }
  }, [doctorId, initialDoctor]);

  const loadDoctor = async () => {
    try {
      setLoading(true);
      const response = await doctorAPI.getById(doctorId);
      setDoctor(response.data);
      const reviewsResponse = await reviewAPI.doctor(doctorId).catch(() => ({ data: [] }));
      setReviews(reviewsResponse.data || []);
    } catch (error) {
      console.error('Error loading doctor:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5FAFF] dark:bg-[#051829]">
        <PublicNavbar />
        <div className="mx-auto grid w-full max-w-[1200px] gap-6 px-4 py-10 md:px-8">
          <div className="h-[260px] animate-pulse rounded-[24px] bg-[#E8F2FF] dark:bg-[#0A2138]" />
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="h-[320px] animate-pulse rounded-[20px] bg-[#E8F2FF] dark:bg-[#0A2138]" />
            <div className="h-[320px] animate-pulse rounded-[20px] bg-[#E8F2FF] dark:bg-[#0A2138]" />
          </div>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-[#F5FAFF] dark:bg-[#051829]">
        <PublicNavbar />
        <div className="px-4 py-16">
          <div className="mx-auto max-w-md rounded-[20px] border border-[#DBE7F4] bg-white p-10 text-center shadow-[0_16px_40px_rgba(0,74,172,0.10)] dark:border-[#16385A] dark:bg-[#0A2138]">
            <Stethoscope className="mx-auto mb-4 h-12 w-12 text-[#94A3B8]" />
            <p className="font-semibold text-[#0A2138] dark:text-white">
              {en ? 'Doctor not found' : 'Médico no encontrado'}
            </p>
            <p className="mt-1 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
              {en
                ? 'The profile may no longer be available or the link is incorrect.'
                : 'El perfil puede no estar disponible o el enlace es incorrecto.'}
            </p>
            <Link
              href="/doctors"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#004AAC] px-5 text-sm font-semibold text-white transition hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
            >
              {en ? 'Back to doctors' : 'Volver a médicos'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const name = formatDoctorName(doctor.first_name, doctor.last_name);
  const specialty = doctor.specialties?.[0] || (en ? 'General Medicine' : 'Medicina General');
  const centers: DoctorCenter[] = Array.isArray(doctor.health_centers) && doctor.health_centers.length
    ? doctor.health_centers
    : Array.isArray(doctor.healthCenters) && doctor.healthCenters.length
      ? doctor.healthCenters
      : [{ name: doctor.health_center_name, city: doctor.city, address: doctor.address }].filter((center) => center.name);

  const rating = Number(doctor.average_rating);
  const hasRating = Number.isFinite(rating) && rating > 0;
  const price = Number(doctor.consultation_price);
  const hasPrice = Number.isFinite(price) && price > 0;
  const experience = Number(doctor.years_experience);
  const hasExperience = Number.isFinite(experience) && experience > 0;
  const duration = Number(doctor.consultation_duration);
  const hasDuration = Number.isFinite(duration) && duration > 0;
  const isPatient = user?.role === 'patient';
  const bookingPath = `/booking?doctorId=${doctorId}`;
  const loginPath = `/login?redirect=${encodeURIComponent(bookingPath)}`;
  const registerPath = `/register?type=patient&redirect=${encodeURIComponent(bookingPath)}`;

  const bookingAction = isPatient ? (
    <Link
      href={bookingPath}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5EC4FF] text-sm font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#8ED6FF]"
    >
      <CalendarCheck className="h-4 w-4" />
      {en ? 'Book appointment' : 'Agendar cita'}
    </Link>
  ) : (
    <>
      <Link
        href={loginPath}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5EC4FF] text-sm font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#8ED6FF]"
      >
        <LogIn className="h-4 w-4" />
        {en ? 'Sign in to book' : 'Inicia sesión para agendar'}
      </Link>
      <p className="mt-2.5 text-center text-xs text-cyan-100">
        {en ? 'Patient account required' : 'Necesitas una cuenta de paciente'}
      </p>
      <Link href={registerPath} className="mt-1 block text-center text-xs font-semibold text-white underline underline-offset-4">
        {en ? 'Create a free account' : 'Crear cuenta gratis'}
      </Link>
    </>
  );

  const content = (
    <div className="relative min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      {!isPatient && <PublicNavbar />}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-24 h-80 w-80 rounded-full bg-cyan-300/30 blur-3xl" />
        <div className="absolute right-[-120px] top-10 h-96 w-96 rounded-full bg-blue-400/25 blur-3xl" />
      </div>

      <main className="relative mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8">
        <nav className="mb-4 flex items-center gap-1.5 text-sm text-[#5B6F86] dark:text-[#A4B8CD]" aria-label="Ruta de navegación">
          <Link href="/doctors" className="transition hover:text-[#004AAC] dark:hover:text-[#5EC4FF]">
            {en ? 'Doctors' : 'Médicos'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-semibold text-[#0A2138] dark:text-white">{name}</span>
        </nav>

        <section className="relative overflow-hidden rounded-[24px] bg-[#05213F] px-6 py-8 text-white shadow-2xl md:px-10 md:py-10">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#5EC4FF]/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_320px] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-[20px] border border-white/15 bg-white/10 text-2xl font-bold text-cyan-100">
                  {doctor.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={doctor.avatar} alt={formatPersonName(doctor.first_name, doctor.last_name)} className="h-full w-full object-cover" />
                  ) : (
                    `${doctor.first_name?.[0] || 'D'}${doctor.last_name?.[0] || ''}`
                  )}
                </div>
                <div className="min-w-0">
                  <p className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-cyan-100">
                      {en ? 'Medical profile' : 'Perfil médico'}
                    </span>
                    {doctor.teleconsultation_enabled && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-100">
                        <Video className="h-3.5 w-3.5" />
                        {en ? 'Telehealth' : 'Teleconsulta'}
                      </span>
                    )}
                  </p>
                  <h1 className="text-[clamp(1.8rem,3vw,2.4rem)] font-bold leading-tight text-white">{name}</h1>
                  <p className="mt-1 text-base font-semibold text-[#5EC4FF]">{specialty}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-cyan-50">
                {hasRating ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                    <span aria-hidden="true">★</span>
                    {rating.toFixed(1)}
                    <span className="font-normal text-cyan-100">
                      ({reviews.length} {reviews.length === 1 ? (en ? 'review' : 'reseña') : (en ? 'reviews' : 'reseñas')})
                    </span>
                  </span>
                ) : (
                  <span className="text-cyan-100">{en ? 'No ratings yet' : 'Sin valoraciones aún'}</span>
                )}
                {hasExperience && (
                  <span className="inline-flex items-center gap-1.5 text-cyan-100">
                    <GraduationCap className="h-4 w-4" />
                    {experience} {en ? 'years of experience' : 'años de experiencia'}
                  </span>
                )}
                {centers[0]?.name && (
                  <span className="inline-flex items-center gap-1.5 text-cyan-100">
                    <MapPin className="h-4 w-4" />
                    {centers[0].name}
                    {centers[0].city ? ` · ${centers[0].city}` : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-[18px] border border-white/10 bg-white/5 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-cyan-200">
                {en ? 'Consultation from' : 'Consulta desde'}
              </p>
              <p className="mt-1 text-3xl font-bold text-white">
                {hasPrice ? `$${price.toLocaleString('en-US')}` : (en ? 'Ask the center' : 'Consultar precio')}
              </p>
              {hasDuration && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-cyan-100">
                  <Clock3 className="h-4 w-4" />
                  {duration} min
                </p>
              )}
              <div className="mt-5">{bookingAction}</div>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="grid gap-6">
            {doctor.bio && (
              <section className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_8px_24px_rgba(0,74,172,0.06)] dark:border-[#16385A] dark:bg-[#0A2138]">
                <h2 className="text-xl font-bold text-[#0A2138] dark:text-white">{en ? 'About the doctor' : 'Sobre el médico'}</h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#5B6F86] dark:text-[#A4B8CD]">{doctor.bio}</p>
              </section>
            )}

            {doctor.specialties?.length > 0 && (
              <section className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_8px_24px_rgba(0,74,172,0.06)] dark:border-[#16385A] dark:bg-[#0A2138]">
                <h2 className="text-xl font-bold text-[#0A2138] dark:text-white">{en ? 'Specialties' : 'Especialidades'}</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {doctor.specialties.map((spec: string) => (
                    <span
                      key={spec}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F2FF] px-3.5 py-1.5 text-sm font-semibold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]"
                    >
                      <Stethoscope className="h-3.5 w-3.5" />
                      {spec}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {centers.length > 0 && (
              <section className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_8px_24px_rgba(0,74,172,0.06)] dark:border-[#16385A] dark:bg-[#0A2138]">
                <h2 className="text-xl font-bold text-[#0A2138] dark:text-white">
                  {en ? 'Where they see patients' : 'Centros de atención'}
                </h2>
                <div className="mt-4 grid gap-3">
                  {centers.map((center, index) => (
                    <div
                      key={`${center.id || center.name}-${index}`}
                      className="flex items-start gap-3 rounded-[14px] border border-[#DBE7F4] bg-[#F5FAFF] p-4 dark:border-[#16385A] dark:bg-[#0D2C47]"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#004AAC] dark:bg-[#0A2138] dark:text-[#5EC4FF]">
                        <Building2 className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-semibold text-[#0A2138] dark:text-white">
                          {center.name}
                          {center.is_primary && (
                            <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#004AAC] dark:bg-[#123A5C] dark:text-[#5EC4FF]">
                              {en ? 'Primary' : 'Principal'}
                            </span>
                          )}
                        </p>
                        {(center.address || center.city) && (
                          <p className="mt-1 flex items-start gap-1.5 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {[center.address, center.city].filter(Boolean).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {doctor.accepted_insurances?.length > 0 && (
              <section className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <h2 className="flex items-center gap-2 text-xl font-bold text-emerald-950 dark:text-emerald-100">
                  <ShieldCheck className="h-5 w-5" />
                  {en ? 'Accepted insurance' : 'Seguros aceptados'}
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {doctor.accepted_insurances.map((insurer: string) => (
                    <span
                      key={insurer}
                      className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-100"
                    >
                      {insurer}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="grid content-start gap-6">
            <section className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_8px_24px_rgba(0,74,172,0.06)] dark:border-[#16385A] dark:bg-[#0A2138]">
              <h2 className="text-xl font-bold text-[#0A2138] dark:text-white">{en ? 'Professional details' : 'Datos del profesional'}</h2>
              <dl className="mt-4 grid gap-3 text-sm">
                {doctor.license_number && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#5B6F86] dark:text-[#A4B8CD]">{en ? 'License' : 'Exequátur'}</dt>
                    <dd className="text-right font-semibold text-[#0A2138] dark:text-white">{doctor.license_number}</dd>
                  </div>
                )}
                {hasExperience && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#5B6F86] dark:text-[#A4B8CD]">{en ? 'Experience' : 'Experiencia'}</dt>
                    <dd className="text-right font-semibold text-[#0A2138] dark:text-white">
                      {experience} {en ? 'years' : 'años'}
                    </dd>
                  </div>
                )}
                {hasDuration && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#5B6F86] dark:text-[#A4B8CD]">{en ? 'Visit length' : 'Duración'}</dt>
                    <dd className="text-right font-semibold text-[#0A2138] dark:text-white">{duration} min</dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[#5B6F86] dark:text-[#A4B8CD]">{en ? 'Format' : 'Modalidad'}</dt>
                  <dd className="text-right font-semibold text-[#0A2138] dark:text-white">
                    {doctor.teleconsultation_enabled
                      ? (en ? 'In person and video' : 'Presencial y video')
                      : (en ? 'In person' : 'Presencial')}
                  </dd>
                </div>
              </dl>
              {!isPatient && (
                <Link
                  href={registerPath}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#DBE7F4] text-sm font-semibold text-[#0A2138] transition hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
                >
                  {en ? 'Create an account to book' : 'Crear cuenta para reservar'}
                </Link>
              )}
            </section>

            <section className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_8px_24px_rgba(0,74,172,0.06)] dark:border-[#16385A] dark:bg-[#0A2138]">
              <h2 className="flex items-center justify-between gap-3 text-xl font-bold text-[#0A2138] dark:text-white">
                {en ? 'Reviews' : 'Reseñas'}
                {hasRating && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                    ★ {rating.toFixed(1)}
                  </span>
                )}
              </h2>
              {reviews.length === 0 ? (
                <p className="mt-4 rounded-[14px] bg-[#F5FAFF] p-5 text-center text-sm text-[#5B6F86] dark:bg-[#0D2C47] dark:text-[#A4B8CD]">
                  {en ? 'No reviews yet' : 'Sin reseñas aún'}
                </p>
              ) : (
                <div className="mt-4 grid gap-4">
                  {reviews.map((review: any, index: number) => (
                    <div
                      key={review.id || index}
                      className="border-b border-[#DBE7F4] pb-4 last:border-b-0 last:pb-0 dark:border-[#16385A]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <strong className="text-sm font-semibold text-[#0A2138] dark:text-white">
                          {review.patient_name || formatPersonName(review.first_name, review.last_name)}
                        </strong>
                        <span className="shrink-0 text-sm font-semibold text-amber-500">★ {review.rating}</span>
                      </div>
                      {review.comment && (
                        <p className="mt-1.5 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">{review.comment}</p>
                      )}
                      {review.created_at && (
                        <p className="mt-1.5 text-xs text-[#94A3B8] dark:text-[#7C93AC]">{formatDate(review.created_at)}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );

  if (user?.role === 'patient') {
    return (
      <PatientShell
        title={en ? 'Doctor profile' : 'Perfil médico'}
        subtitle={en ? 'Review the professional information before booking' : 'Revisa la información del profesional antes de agendar'}
      >
        <div className="-mx-4 -my-6 md:-mx-8">{content}</div>
      </PatientShell>
    );
  }

  return content;
}
