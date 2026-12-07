'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Stethoscope,
  Users,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  FileText,
  Building2,
  ArrowLeft,
} from 'lucide-react';
import { maskDominicanId, maskInsuranceNumber, maskExequatur, maskPhone } from '@/utils/inputMasks';
import { dashboardForRole, safeRedirectForRole } from '@/utils/roles';

const especialidades = [
  'Medicina General',
  'Cardiología',
  'Pediatría',
  'Dermatología',
  'Ginecología y Obstetricia',
  'Neurología',
  'Oftalmología',
  'Ortopedia',
  'Psiquiatría',
  'Medicina Interna',
  'Cirugía General',
  'Otorrinolaringología',
  'Urología',
  'Endocrinología',
  'Gastroenterología',
  'Neumología',
  'Reumatología',
  'Oncología',
  'Nefrología',
  'Otra especialidad'
];

const inputClass =
  'w-full rounded-xl border border-[#DBE7F4] bg-white py-3 pl-10 pr-4 text-[#0A2138] placeholder:text-[#93A6BA] transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#004AAC]/30 dark:border-[#16385A] dark:bg-[#0A2138] dark:text-white dark:placeholder:text-[#6E8299]';

const selectClass = `${inputClass} appearance-none bg-white pr-4 dark:bg-[#0A2138]`;

const labelClass = 'mb-1 block text-sm font-medium text-[#16385A] dark:text-[#DBE7F4]';

const checkboxClass = 'h-4 w-4 rounded border-[#DBE7F4] text-[#004AAC] focus:ring-[#004AAC] dark:border-[#16385A]';

function VerificationNotice({ email, initiallySent }: { email: string; initiallySent: boolean }) {
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [resendError, setResendError] = useState('');

  // Igual que el formulario: el i18n traduce el DOM ya pintado, así que avisamos
  // cuando el reenvío agrega un mensaje o un error nuevo.
  useEffect(() => {
    window.dispatchEvent(new Event('saludclick:content-change'));
  }, [feedback, resendError, resending]);

  const handleResend = async () => {
    setResending(true);
    setFeedback('');
    setResendError('');
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || '/api'}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}) as { message?: string });
      if (!response.ok) throw new Error(data?.message || 'No se pudo reenviar el correo.');
      setFeedback(data?.message || 'Te enviamos un nuevo enlace de verificación.');
    } catch (err) {
      setResendError(err instanceof Error && err.message ? err.message : 'No se pudo reenviar el correo.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F8FC] px-4 py-10 text-[#0A2138] dark:bg-[#06182B] dark:text-[#EAF4FF]">
      <div className="w-full max-w-md rounded-3xl border border-[#DBE7F4] bg-white p-8 text-center shadow-[0_20px_60px_-30px_rgba(5,33,63,0.35)] dark:border-[#16385A] dark:bg-[#0E2A45]">
        <Link href="/" className="mb-6 inline-flex items-center gap-2.5" aria-label="SaludClick, inicio">
          <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" priority />
          <span className="text-[19px] font-bold tracking-tight text-[#004AAC] dark:text-[#5EC4FF]">
            Salud<span className="text-[#0A2138] dark:text-white">Click</span>
          </span>
        </Link>

        <div className="mb-4 inline-flex rounded-2xl bg-[#EAF2FB] p-3 dark:bg-[#16385A]">
          <Mail className="h-6 w-6 text-[#004AAC] dark:text-[#5EC4FF]" aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-bold">Revisa tu correo</h1>
        <p className="mt-2 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
          Te enviamos un enlace de verificación a <span className="font-semibold break-all">{email}</span>. Abre ese
          enlace para activar tu cuenta.
        </p>
        <p className="mt-3 text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
          El enlace vence en 24 horas. Si no lo ves, revisa la carpeta de spam.
        </p>

        {!initiallySent && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
            No pudimos confirmar el envío del primer correo. Solicita uno nuevo con el botón de abajo.
          </p>
        )}

        {feedback && (
          <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-300">
            {feedback}
          </p>
        )}
        {resendError && (
          <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
            {resendError}
          </p>
        )}

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          aria-busy={resending}
          className="mt-6 w-full rounded-xl border border-[#DBE7F4] py-3 font-semibold text-[#004AAC] transition hover:border-[#004AAC] hover:bg-[#F4F8FC] disabled:opacity-50 dark:border-[#16385A] dark:text-[#5EC4FF] dark:hover:border-[#5EC4FF] dark:hover:bg-[#16385A]"
        >
          {resending ? 'Reenviando…' : 'Reenviar correo de verificación'}
        </button>

        <Link
          href="/login"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#004AAC] py-3 font-semibold text-white transition hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
        >
          Ir a iniciar sesión
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F8FC] dark:bg-[#06182B]" />}>
      <RegisterContent />
    </Suspense>
  );
}

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');
  const [userType, setUserType] = useState('patient');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('type');
      if (t) setUserType(t);
    } catch {
      /* ignore during SSR or if window is not available */
    }
  }, []);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    documentNumber: '',
    hasInsurance: false,
    insuranceProvider: '',
    insuranceNumber: '',
    especialidad: '',
    exequatur: '',
    clinic: '',
    healthCenterId: '',
    healthCenterMode: 'existing',
    acceptTerms: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [healthCenters, setHealthCenters] = useState<any[]>([]);
  const [verification, setVerification] = useState<{ email: string; sent: boolean } | null>(null);

  // El i18n traduce el DOM ya renderizado: avisamos cuando aparece texto nuevo
  // (cambio de tipo de cuenta, errores, medidor de contraseña o aviso de correo).
  useEffect(() => {
    window.dispatchEvent(new Event('saludclick:content-change'));
  }, [userType, error, passwordStrength, verification]);

  useEffect(() => {
    async function loadHealthCenters() {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || '/api'}/doctors/health-centers/list`);
        const data = await response.json();
        setHealthCenters(data?.data || []);
      } catch (err) {
        console.error('Error cargando centros:', err);
      }
    }

    loadHealthCenters();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const maskedValue = name === 'phone'
      ? maskPhone(value)
      : name === 'documentNumber'
        ? maskDominicanId(value)
        : name === 'exequatur'
          ? maskExequatur(value)
        : name === 'insuranceNumber'
          ? maskInsuranceNumber(value)
          : value;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : maskedValue,
    });

    // Calcular fortaleza de contraseña
    if (name === 'password') {
      let strength = 0;
      if (value.length >= 8) strength++;
      if (value.match(/[A-Z]/)) strength++;
      if (value.match(/[0-9]/)) strength++;
      if (value.match(/[^A-Za-z0-9]/)) strength++;
      setPasswordStrength(strength);
    }
  };

  const getPasswordStrengthColor = () => {
    switch (passwordStrength) {
      case 1: return 'bg-red-500';
      case 2: return 'bg-orange-500';
      case 3: return 'bg-yellow-500';
      case 4: return 'bg-green-500';
      default: return 'bg-gray-300 dark:bg-[#16385A]';
    }
  };

  const getPasswordStrengthText = () => {
    switch (passwordStrength) {
      case 1: return 'Débil';
      case 2: return 'Regular';
      case 3: return 'Buena';
      case 4: return 'Excelente';
      default: return '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    if (formData.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (!formData.acceptTerms) {
      setError('Debes aceptar los términos y condiciones.');
      return;
    }

    if (userType === 'doctor' && !formData.especialidad) {
      setError('Selecciona tu especialidad.');
      return;
    }

    if (userType === 'doctor' && !formData.exequatur.trim()) {
      setError('Indica tu número de exequátur para validar tu información médica.');
      return;
    }

    if (userType === 'doctor' && formData.healthCenterMode === 'existing' && !formData.healthCenterId) {
      setError('Selecciona un centro existente o marca «Otro…» si no aparece.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || '/api'}/auth/register`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: formData.email,
            password: formData.password,
            phone: formData.phone,
            documentNumber: userType === 'patient' ? formData.documentNumber : undefined,
            hasInsurance: userType === 'patient' ? formData.hasInsurance : undefined,
            insuranceProvider: userType === 'patient' ? formData.insuranceProvider : undefined,
            insuranceNumber: userType === 'patient' ? formData.insuranceNumber : undefined,
            role: userType,
            ...(userType === 'doctor' && {
              especialidad: formData.especialidad,
              exequatur: formData.exequatur,
              clinic: formData.healthCenterMode === 'other' ? formData.clinic : undefined,
              healthCenterId: formData.healthCenterMode === 'existing' ? formData.healthCenterId : undefined,
              healthCenterMode: formData.healthCenterMode,
            }),
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}) as {
          message?: string;
          errors?: { msg?: string }[];
        });
        const firstValidationError = Array.isArray(errorData?.errors) ? errorData.errors[0]?.msg : '';
        const message = errorData?.message === 'Email already registered'
          ? 'Ese correo ya está registrado. Inicia sesión o usa otro correo.'
          : errorData?.message || firstValidationError || 'Revisa los datos del formulario: hay campos inválidos o incompletos.';
        throw new Error(message);
      }

      const data = await response.json();

      if (data.data?.requiresEmailVerification) {
        setVerification({ email: formData.email, sent: Boolean(data.data.verificationEmailSent) });
        return;
      }

      if (data.data?.user) {
        // La sesión vive en la cookie HttpOnly; aquí solo se cachea el perfil.
        localStorage.setItem('user', JSON.stringify(data.data.user));
        const role = data.data.user?.role || userType;
        router.push(safeRedirectForRole(redirect, role) || dashboardForRole(role));
      } else if (userType === 'doctor') {
        // Si es médico, redirigir a página de espera
        router.push('/doctor/pending-approval');
      } else {
        const target = safeRedirectForRole(redirect, userType);
        router.push(target ? `/login?registered=true&redirect=${encodeURIComponent(target)}` : '/login?registered=true');
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message && !/^HTTP error! status/i.test(err.message)
          ? err.message
          : 'No pudimos crear tu cuenta. Intenta de nuevo en unos minutos.',
      );
    } finally {
      setLoading(false);
    }
  };

  if (verification) {
    return <VerificationNotice email={verification.email} initiallySent={verification.sent} />;
  }

  const isDoctor = userType === 'doctor';
  const pendingRedirect = safeRedirectForRole(redirect, userType);

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#0A2138] dark:bg-[#06182B] dark:text-[#EAF4FF] lg:flex">
      {/* Panel izquierdo */}
      <aside className="relative hidden overflow-hidden bg-[#05213F] p-12 text-[#DBE7F4] lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#004AAC]/40 blur-3xl" />
          <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-[#5EC4FF]/20 blur-3xl" />
        </div>

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SaludClick, inicio">
            <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" priority />
            <span className="text-[19px] font-bold tracking-tight text-[#5EC4FF]">
              Salud<span className="text-white">Click</span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold leading-tight text-white">
            {isDoctor ? 'Únete como profesional de la salud' : 'Comienza tu viaje de salud'}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[#C3D6EA]">
            {isDoctor
              ? 'Conecta con pacientes, gestiona tus citas y haz crecer tu práctica médica con nuestra plataforma.'
              : 'Agenda citas médicas, gestiona tu historial y conecta con los mejores profesionales de la salud.'}
          </p>

          <ul className="mt-8 space-y-4 text-[#DBE7F4]">
            {isDoctor ? (
              <>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Gestión inteligente de citas</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Portal profesional personalizado</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Conecta con nuevos pacientes</span>
                </li>
              </>
            ) : (
              <>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Acceso a médicos verificados</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Agendamiento en segundos</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
                  <span>Historial médico digital seguro</span>
                </li>
              </>
            )}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-sm text-[#A4B8CD]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Conexión cifrada y datos protegidos</span>
        </div>
      </aside>

      {/* Panel derecho */}
      <main className="flex flex-1 flex-col px-4 pb-28 pt-6 sm:px-8 md:pt-8 lg:pb-8">
        <div className="mb-6 flex items-center justify-between gap-3 lg:justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6F86] transition hover:text-[#004AAC] dark:text-[#A4B8CD] dark:hover:text-[#5EC4FF] lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Inicio
          </Link>
        </div>

        <div className="flex flex-1 items-start justify-center lg:items-center">
          <div className="w-full max-w-[480px]">
            <div className="mb-6 text-center lg:hidden">
              <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SaludClick, inicio">
                <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" priority />
                <span className="text-[19px] font-bold tracking-tight text-[#004AAC] dark:text-[#5EC4FF]">
                  Salud<span className="text-[#0A2138] dark:text-white">Click</span>
                </span>
              </Link>
            </div>

            {/* Selector de tipo de usuario */}
            <div
              className="mb-6 flex rounded-2xl border border-[#DBE7F4] bg-white p-1 dark:border-[#16385A] dark:bg-[#0E2A45]"
              role="group"
              aria-label="Tipo de cuenta"
            >
              <button
                type="button"
                onClick={() => setUserType('patient')}
                aria-pressed={!isDoctor}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 transition-all ${
                  !isDoctor
                    ? 'bg-[#004AAC] text-white shadow-sm dark:bg-[#5EC4FF] dark:text-[#05213F]'
                    : 'text-[#5B6F86] hover:text-[#0A2138] dark:text-[#A4B8CD] dark:hover:text-white'
                }`}
              >
                <Users className="h-5 w-5" aria-hidden="true" />
                <span className="font-medium">Paciente</span>
              </button>
              <button
                type="button"
                onClick={() => setUserType('doctor')}
                aria-pressed={isDoctor}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 transition-all ${
                  isDoctor
                    ? 'bg-[#004AAC] text-white shadow-sm dark:bg-[#5EC4FF] dark:text-[#05213F]'
                    : 'text-[#5B6F86] hover:text-[#0A2138] dark:text-[#A4B8CD] dark:hover:text-white'
                }`}
              >
                <Stethoscope className="h-5 w-5" aria-hidden="true" />
                <span className="font-medium">Médico</span>
              </button>
            </div>

            {/* Formulario */}
            <div className="rounded-3xl border border-[#DBE7F4] bg-white p-6 shadow-[0_20px_60px_-30px_rgba(5,33,63,0.35)] dark:border-[#16385A] dark:bg-[#0E2A45] sm:p-8">
              <div className="mb-6 text-center">
                <div className="mb-4 inline-flex rounded-2xl bg-[#EAF2FB] p-3 dark:bg-[#16385A]">
                  {isDoctor ? (
                    <Stethoscope className="h-6 w-6 text-[#004AAC] dark:text-[#5EC4FF]" aria-hidden="true" />
                  ) : (
                    <UserCheck className="h-6 w-6 text-[#004AAC] dark:text-[#5EC4FF]" aria-hidden="true" />
                  )}
                </div>
                <h2 className="text-2xl font-bold">{isDoctor ? 'Registro de médico' : 'Crear cuenta'}</h2>
                <p className="mt-1 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                  {isDoctor ? 'Completa tus datos para unirte a nuestra red' : 'Regístrate para comenzar a agendar citas'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" aria-busy={loading} noValidate>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-firstName" className={labelClass}>Nombre</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                      <input
                        id="reg-firstName"
                        type="text"
                        name="firstName"
                        placeholder="Juan"
                        autoComplete="given-name"
                        value={formData.firstName}
                        onChange={handleChange}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-lastName" className={labelClass}>Apellido</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                      <input
                        id="reg-lastName"
                        type="text"
                        name="lastName"
                        placeholder="Pérez"
                        autoComplete="family-name"
                        value={formData.lastName}
                        onChange={handleChange}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className={labelClass}>Correo electrónico</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="reg-email"
                      type="email"
                      name="email"
                      placeholder="correo@ejemplo.com"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-phone" className={labelClass}>Teléfono</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="reg-phone"
                      type="tel"
                      name="phone"
                      placeholder="+1 829-555-1234"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>
                </div>

                {!isDoctor && (
                  <>
                    <div>
                      <label htmlFor="reg-documentNumber" className={labelClass}>Cédula</label>
                      <div className="relative">
                        <FileText className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                        <input
                          id="reg-documentNumber"
                          type="text"
                          name="documentNumber"
                          placeholder="000-0000000-0"
                          value={formData.documentNumber}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="reg-hasInsurance"
                        type="checkbox"
                        name="hasInsurance"
                        checked={formData.hasInsurance}
                        onChange={handleChange}
                        className={checkboxClass}
                      />
                      <label htmlFor="reg-hasInsurance" className="text-sm font-medium text-[#16385A] dark:text-[#DBE7F4]">
                        ¿Tienes seguro médico?
                      </label>
                    </div>
                    {formData.hasInsurance && (
                      <>
                        <div>
                          <label htmlFor="reg-insuranceProvider" className={labelClass}>Aseguradora</label>
                          <input
                            id="reg-insuranceProvider"
                            type="text"
                            name="insuranceProvider"
                            value={formData.insuranceProvider}
                            onChange={handleChange}
                            required
                            className={`${inputClass} pl-4`}
                          />
                        </div>
                        <div>
                          <label htmlFor="reg-insuranceNumber" className={labelClass}>Número de seguro / NSS</label>
                          <input
                            id="reg-insuranceNumber"
                            type="text"
                            name="insuranceNumber"
                            value={formData.insuranceNumber}
                            onChange={handleChange}
                            required
                            className={`${inputClass} pl-4`}
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                {isDoctor && (
                  <>
                    <div>
                      <label htmlFor="reg-especialidad" className={labelClass}>Especialidad</label>
                      <div className="relative">
                        <Stethoscope className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                        <select
                          id="reg-especialidad"
                          name="especialidad"
                          value={formData.especialidad}
                          onChange={handleChange}
                          required
                          className={selectClass}
                        >
                          <option value="">Selecciona tu especialidad</option>
                          {especialidades.map(esp => (
                            <option key={esp} value={esp}>{esp}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-exequatur" className={labelClass}>Número de exequátur</label>
                      <div className="relative">
                        <FileText className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                        <input
                          id="reg-exequatur"
                          type="text"
                          name="exequatur"
                          placeholder="Ej: 123-45"
                          value={formData.exequatur}
                          onChange={handleChange}
                          required
                          className={inputClass}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
                        Se validará junto a tu nombre completo usando la fuente oficial del SNS cuando esté disponible.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="reg-healthCenterId" className={labelClass}>Centro o clínica</label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                        <select
                          id="reg-healthCenterId"
                          name="healthCenterId"
                          value={formData.healthCenterMode === 'other' ? 'other' : formData.healthCenterId}
                          onChange={(event) => {
                            const value = event.target.value;
                            setFormData({
                              ...formData,
                              healthCenterMode: value === 'other' ? 'other' : 'existing',
                              healthCenterId: value === 'other' ? '' : value,
                              clinic: value === 'other' ? formData.clinic : '',
                            });
                          }}
                          required
                          className={selectClass}
                        >
                          <option value="">Selecciona un centro</option>
                          {healthCenters.map((center) => (
                            <option key={center.id} value={center.id}>
                              {center.name}{center.city ? ` - ${center.city}` : ''}
                            </option>
                          ))}
                          <option value="other">Otro...</option>
                        </select>
                      </div>
                      {formData.healthCenterMode === 'other' && (
                        <input
                          type="text"
                          name="clinic"
                          placeholder="Nombre del centro o clínica"
                          aria-label="Nombre del centro o clínica"
                          value={formData.clinic}
                          onChange={handleChange}
                          className={`${inputClass} mt-3 pl-4`}
                        />
                      )}
                      <p className="mt-1 text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
                        Si eliges «Otro…», al completar tu perfil podrás seleccionar un centro existente o solicitar uno nuevo.
                      </p>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="reg-password" className={labelClass}>Contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Mínimo 8 caracteres"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      aria-describedby="reg-password-strength"
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#93A6BA] transition hover:bg-[#F4F8FC] hover:text-[#004AAC] dark:hover:bg-[#16385A] dark:hover:text-[#5EC4FF]"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                    </button>
                  </div>
                  {formData.password && (
                    <div id="reg-password-strength" className="mt-2">
                      <div className="mb-1 flex gap-1">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`h-1 flex-1 rounded-full ${
                              level <= passwordStrength ? getPasswordStrengthColor() : 'bg-[#DBE7F4] dark:bg-[#16385A]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
                        Fortaleza: <span className="font-medium">{getPasswordStrengthText()}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-confirmPassword" className={labelClass}>Confirmar contraseña</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="reg-confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      placeholder="Repite tu contraseña"
                      autoComplete="new-password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showConfirmPassword}
                      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#93A6BA] transition hover:bg-[#F4F8FC] hover:text-[#004AAC] dark:hover:bg-[#16385A] dark:hover:text-[#5EC4FF]"
                    >
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    id="reg-acceptTerms"
                    type="checkbox"
                    name="acceptTerms"
                    checked={formData.acceptTerms}
                    onChange={handleChange}
                    required
                    className={`${checkboxClass} mt-1`}
                  />
                  <label htmlFor="reg-acceptTerms" className="text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                    Acepto los{' '}
                    <Link href="/terms" className="font-medium text-[#004AAC] hover:underline dark:text-[#5EC4FF]">
                      términos y condiciones
                    </Link>{' '}
                    y la{' '}
                    <Link href="/privacy" className="font-medium text-[#004AAC] hover:underline dark:text-[#5EC4FF]">
                      política de privacidad
                    </Link>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#004AAC] py-3 font-semibold text-white transition hover:bg-[#003A88] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004AAC] focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF] dark:focus-visible:ring-offset-[#0E2A45]"
                >
                  {loading ? (
                    <>
                      <span
                        className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden="true"
                      />
                      Creando cuenta…
                    </>
                  ) : (
                    <>
                      {isDoctor ? 'Solicitar acceso' : 'Crear cuenta'}
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                ¿Ya tienes cuenta?{' '}
                <Link
                  href={pendingRedirect ? `/login?redirect=${encodeURIComponent(pendingRedirect)}` : '/login'}
                  className="font-semibold text-[#004AAC] hover:underline dark:text-[#5EC4FF]"
                >
                  Inicia sesión
                </Link>
              </p>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Conexión segura mediante SSL/TLS</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
