'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { authAPI } from '@/utils/api';
import { useI18n } from '@/i18n';
import { dashboardForRole, safeRedirectForRole } from '@/utils/roles';
import { useAuthStore } from '@/store';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Stethoscope,
  CheckCircle,
  LogIn,
  ArrowLeft,
} from 'lucide-react';


/**
 * La cookie CSRF (legible por JS) solo existe cuando hay una sesión abierta,
 * así que sirve para no consultar `/auth/me` —ni generar un 401— al entrar
 * como visitante.
 */
function hasSessionHint() {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith('saludclick_csrf='));
}

type AuthError = { message?: string; code?: string; status?: number };

function asAuthError(error: unknown): AuthError {
  return error && typeof error === 'object' ? (error as AuthError) : {};
}

function translateAuthError(error: unknown) {
  const { message = '', code, status } = asAuthError(error);

  if (code === 'EMAIL_NOT_VERIFIED') {
    return 'Tu correo todavía no está verificado. Revisa tu bandeja de entrada.';
  }
  if (status === 401 || /invalid email or password/i.test(message)) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
  }
  if (status === 429 || /too many login attempts|demasiados intentos/i.test(message)) {
    return 'Demasiados intentos. Espera unos minutos antes de volver a intentar.';
  }
  if (status === 403) {
    return 'Tu cuenta no tiene permiso para iniciar sesión. Contacta a soporte.';
  }
  if (!status || status >= 500) {
    if (!status || /failed to fetch|networkerror|load failed/i.test(message)) {
      return 'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
    }
    return 'Tuvimos un problema en el servidor. Intenta de nuevo en unos minutos.';
  }
  if (!message || /^HTTP error! status: \d+/i.test(message)) {
    return 'No pudimos iniciar sesión. Intenta de nuevo.';
  }
  return message;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F8FC] dark:bg-[#06182B]" />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const setUser = useAuthStore((state) => state.setUser);
  const redirect = searchParams.get('redirect');
  const justRegistered = searchParams.get('registered') === 'true';

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendState, setResendState] = useState({ loading: false, message: '', error: '' });

  useEffect(() => {
    try {
      const rememberedEmail = localStorage.getItem('rememberedEmail');
      if (rememberedEmail) {
        setFormData((current) => ({
          ...current,
          email: rememberedEmail,
          rememberMe: true,
        }));
      }
    } catch {
      // El login sigue funcionando si el almacenamiento del navegador no está disponible.
    }
  }, []);

  // El i18n traduce el DOM ya renderizado: avisamos cuando aparecen textos nuevos
  // (error de acceso, aviso de correo no verificado o resultado del reenvío).
  useEffect(() => {
    window.dispatchEvent(new Event('saludclick:content-change'));
  }, [error, unverifiedEmail, resendState, justRegistered]);

  // Si ya hay sesión activa se redirige en segundo plano, sin bloquear el formulario.
  useEffect(() => {
    if (!hasSessionHint()) return;
    let active = true;
    authAPI
      .me()
      .then((response) => {
        if (!active || !response?.data) return;
        const role = response.data.role;
        router.replace(safeRedirectForRole(redirect, role) || dashboardForRole(role));
      })
      .catch(() => {
        // Sin sesión: el formulario ya está visible.
      });
    return () => {
      active = false;
    };
  }, [redirect, router]);

  useEffect(() => {
    const googleStatus = searchParams.get('google');
    if (googleStatus === 'error') {
      setError(searchParams.get('message') || 'No se pudo iniciar sesión con Google. Intenta de nuevo.');
      return;
    }
    if (googleStatus !== 'success') return;

    let active = true;
    authAPI
      .me()
      .then((response) => {
        if (!active || !response.data) return;
        const user = {
          id: response.data.id,
          email: response.data.email,
          firstName: response.data.first_name || response.data.firstName,
          lastName: response.data.last_name || response.data.lastName,
          role: response.data.role,
          avatar: response.data.avatar,
        };
        setUser(user);
        localStorage.setItem('user', JSON.stringify(user));
        router.replace(safeRedirectForRole(redirect, user.role) || dashboardForRole(user.role));
      })
      .catch(() => {
        if (active) setError('La cuenta de Google se autenticó, pero no se pudo cargar el perfil.');
      });
    return () => {
      active = false;
    };
  }, [redirect, router, searchParams, setUser]);

  const handleGoogleLogin = () => {
    const currentRedirect = safeRedirectForRole(redirect) || '';
    window.location.assign(authAPI.googleLoginUrl(currentRedirect));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    if (name === 'email') {
      // El aviso de verificación pertenece al correo anterior.
      setUnverifiedEmail('');
      setResendState({ loading: false, message: '', error: '' });
    }
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!formData.email || !formData.password) {
      setError('Completa tu correo y contraseña para continuar.');
      return;
    }

    setLoading(true);
    try {
      const data = await authAPI.login(formData.email.trim(), formData.password);
      const user = data.data?.user;

      if (user) {
        setUser(user);
        // La sesión queda en la cookie HttpOnly; solo se cachea el perfil.
        localStorage.setItem('user', JSON.stringify(user));

        if (formData.rememberMe) {
          localStorage.setItem('rememberedEmail', formData.email.trim());
        } else {
          localStorage.removeItem('rememberedEmail');
        }
      }

      router.push(safeRedirectForRole(redirect, user?.role) || dashboardForRole(user?.role));
    } catch (err) {
      if (asAuthError(err).code === 'EMAIL_NOT_VERIFIED') {
        // El aviso ámbar ya explica el problema y ofrece reenviar el correo.
        setUnverifiedEmail(formData.email.trim());
        setError('');
      } else {
        setUnverifiedEmail('');
        setError(translateAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setResendState({ loading: true, message: '', error: '' });
    try {
      const data = await authAPI.resendVerification(unverifiedEmail);
      setResendState({
        loading: false,
        message: data?.message || 'Te enviamos un nuevo enlace de verificación.',
        error: '',
      });
    } catch (err) {
      const details = asAuthError(err);
      setResendState({
        loading: false,
        message: '',
        error:
          details.status === 429
            ? 'Enviamos varios correos seguidos. Espera unos minutos antes de reintentar.'
            : 'No pudimos reenviar el correo. Intenta de nuevo.',
      });
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#DBE7F4] bg-white py-3 pl-10 pr-4 text-[#0A2138] placeholder:text-[#93A6BA] transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#004AAC]/30 dark:border-[#16385A] dark:bg-[#0A2138] dark:text-white dark:placeholder:text-[#6E8299]';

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
          <h1 className="text-4xl font-bold leading-tight text-white">Bienvenido de vuelta</h1>
          <p className="mt-4 text-lg leading-relaxed text-[#C3D6EA]">
            Accede a tu cuenta para gestionar tus citas médicas, consultar tu historial y conectarte con
            profesionales de la salud.
          </p>

          <ul className="mt-8 space-y-4 text-[#DBE7F4]">
            <li className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
              <span>Tu historial médico, siempre a mano</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
              <span>Gestiona tus citas en un solo lugar</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 shrink-0 text-[#5EC4FF]" aria-hidden="true" />
              <span>Encuentra médicos cerca de ti</span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-sm text-[#A4B8CD]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Conexión cifrada y cierre de sesión por inactividad</span>
        </div>
      </aside>

      {/* Panel derecho */}
      <main className="flex flex-1 flex-col px-4 pb-28 pt-6 sm:px-8 md:pt-8 lg:pb-8">
        <div className="mb-6 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6F86] transition hover:text-[#004AAC] dark:text-[#A4B8CD] dark:hover:text-[#5EC4FF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Inicio
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[440px]">
            <div className="mb-6 text-center lg:hidden">
              <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SaludClick, inicio">
                <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" priority />
                <span className="text-[19px] font-bold tracking-tight text-[#004AAC] dark:text-[#5EC4FF]">
                  Salud<span className="text-[#0A2138] dark:text-white">Click</span>
                </span>
              </Link>
            </div>

            <div className="rounded-3xl border border-[#DBE7F4] bg-white p-6 shadow-[0_20px_60px_-30px_rgba(5,33,63,0.35)] dark:border-[#16385A] dark:bg-[#0E2A45] sm:p-8">
              <div className="mb-6 text-center">
                <div className="mb-4 inline-flex rounded-2xl bg-[#EAF2FB] p-3 dark:bg-[#16385A]">
                  <LogIn className="h-6 w-6 text-[#004AAC] dark:text-[#5EC4FF]" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-bold">Iniciar sesión</h2>
                <p className="mt-1 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                  Ingresa tus credenciales para acceder
                </p>
              </div>

              {justRegistered && !error && (
                <div
                  role="status"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p>Tu cuenta se creó correctamente. Verifica tu correo y luego inicia sesión.</p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              {unverifiedEmail && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  <p className="mb-1 font-semibold">Tu correo todavía no está verificado</p>
                  <p className="mb-3 text-amber-800 dark:text-amber-200">
                    Abre el enlace que enviamos a{' '}
                    <span className="font-semibold break-all">{unverifiedEmail}</span> para activar la cuenta.
                  </p>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendState.loading}
                    aria-busy={resendState.loading}
                    className="w-full rounded-lg border border-amber-300 bg-white py-2 font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-700 dark:bg-[#16385A] dark:text-amber-100 dark:hover:bg-[#1C4468]"
                  >
                    {resendState.loading ? 'Reenviando…' : 'Reenviar correo de verificación'}
                  </button>
                  {resendState.message && (
                    <p role="status" className="mt-2 text-emerald-700 dark:text-emerald-300">
                      {resendState.message}
                    </p>
                  )}
                  {resendState.error && (
                    <p role="alert" className="mt-2 text-red-700 dark:text-red-300">
                      {resendState.error}
                    </p>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" aria-busy={loading} noValidate>
                <div>
                  <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-[#16385A] dark:text-[#DBE7F4]">
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      name="email"
                      autoComplete="username"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      aria-invalid={Boolean(error) || undefined}
                      placeholder="correo@ejemplo.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-[#16385A] dark:text-[#DBE7F4]">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#93A6BA]" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      aria-invalid={Boolean(error) || undefined}
                      placeholder="••••••••"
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
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="group flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={formData.rememberMe}
                      onChange={handleChange}
                      className="h-4 w-4 rounded border-[#DBE7F4] text-[#004AAC] focus:ring-[#004AAC] dark:border-[#16385A]"
                    />
                    <span className="ml-2 text-sm text-[#5B6F86] transition-colors group-hover:text-[#0A2138] dark:text-[#A4B8CD] dark:group-hover:text-white">
                      Recuérdame
                    </span>
                  </label>
                  <Link href="/forgot-password" className="text-sm font-medium text-[#004AAC] hover:underline dark:text-[#5EC4FF]">
                    ¿Olvidaste tu contraseña?
                  </Link>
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
                      Iniciando sesión…
                    </>
                  ) : (
                    <>
                      Iniciar sesión
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#DBE7F4] dark:border-[#16385A]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-sm text-[#5B6F86] dark:bg-[#0E2A45] dark:text-[#A4B8CD]">
                    o continúa con
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#DBE7F4] bg-white py-3 font-semibold text-[#0A2138] transition hover:border-[#004AAC] hover:bg-[#F4F8FC] dark:border-[#16385A] dark:bg-[#0A2138] dark:text-white dark:hover:border-[#5EC4FF] dark:hover:bg-[#16385A]"
              >
                <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M21.35 12.27c0-.72-.06-1.42-.18-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.95 2.94v2.45h3.15c1.84-1.7 2.91-4.2 2.91-7.26Z" />
                  <path fill="#34A853" d="M12 21.7c2.63 0 4.84-.87 6.45-2.37l-3.15-2.45c-.87.58-1.98.92-3.3.92-2.54 0-4.7-1.72-5.47-4.03H3.28v2.53A9.74 9.74 0 0 0 12 21.7Z" />
                  <path fill="#FBBC05" d="M6.53 13.77A5.85 5.85 0 0 1 6.22 12c0-.62.11-1.22.31-1.77V7.7H3.28A9.74 9.74 0 0 0 2.25 12c0 1.57.38 3.05 1.03 4.3l3.25-2.53Z" />
                  <path fill="#EA4335" d="M12 6.2c1.43 0 2.72.49 3.73 1.46l2.8-2.8C16.84 3.27 14.63 2.3 12 2.3a9.74 9.74 0 0 0-8.72 5.4l3.25 2.53C7.3 7.92 9.46 6.2 12 6.2Z" />
                </svg>
                Continuar con Google
              </button>

              <p className="mt-6 text-center text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                ¿No tienes cuenta?{' '}
                <Link
                  href={redirect ? `/register?type=patient&redirect=${encodeURIComponent(redirect)}` : '/register?type=patient'}
                  className="font-semibold text-[#004AAC] hover:underline dark:text-[#5EC4FF]"
                >
                  Regístrate como paciente
                </Link>{' '}
                {t('or')}{' '}
                <Link
                  href={redirect ? `/register?type=doctor&redirect=${encodeURIComponent(redirect)}` : '/register?type=doctor'}
                  className="inline-flex items-center gap-1 font-semibold text-[#004AAC] hover:underline dark:text-[#5EC4FF]"
                >
                  <Stethoscope className="h-4 w-4" aria-hidden="true" />
                  regístrate como médico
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
