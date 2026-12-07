'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  ClipboardList,
  FileText,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
} from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

const copy = {
  es: {
    eyebrow: 'Para médicos',
    title: 'Tus pacientes te encuentran, tu agenda se organiza sola',
    lead: 'Publica tu perfil verificado, define tus centros y horarios, y recibe reservas sin llamadas. Las herramientas clínicas viven en el mismo portal.',
    primary: 'Solicitar acceso',
    secondary: 'Iniciar sesión',
    cardTitle: 'Tu alta en cuatro pasos',
    cardItems: ['Solicita acceso', 'Verificamos tus credenciales', 'Configura tu perfil y agenda', 'Recibe reservas'],
    stepsEyebrow: 'Proceso de alta',
    stepsTitle: 'De la solicitud a tu agenda publicada',
    steps: [
      {
        title: 'Solicita acceso',
        text: 'Completa el registro con tus datos profesionales y tu número de exequátur.',
        details: ['Formulario de registro médico', 'Especialidad y centro de atención', 'Solicitud sin costo'],
      },
      {
        title: 'Verificamos tus credenciales',
        text: 'Revisamos tu exequátur, cédula y soporte de especialidad antes de activar el perfil.',
        details: ['Revisión administrativa', 'Documentos de identidad', 'Soporte de especialidad'],
      },
      {
        title: 'Configura tu perfil',
        text: 'Agrega foto, biografía, centros, horarios, precios y seguros aceptados.',
        details: ['Perfil público con tu foto', 'Horarios por centro o clínica', 'Precio y seguros aceptados'],
      },
      {
        title: 'Recibe reservas',
        text: 'Tus pacientes agendan desde tu perfil y tú ves la agenda en tu portal.',
        details: ['Reservas presenciales y teleconsulta', 'Agenda visible en tu portal', 'Equipo de apoyo con secretarias'],
      },
    ],
    reqEyebrow: 'Requisitos',
    reqTitle: 'Qué necesitas para unirte',
    reqText: 'La verificación protege a los pacientes y también a tu práctica: los perfiles publicados pasan por revisión administrativa.',
    reqs: [
      'Exequátur vigente',
      'Cédula de identidad',
      'Soporte de especialidad',
      'Centro o clínica donde atiendes',
    ],
    toolsEyebrow: 'Portal médico',
    toolsTitle: 'Herramientas para tu día a día',
    tools: [
      {
        title: 'Agenda y disponibilidad',
        text: 'Define días y horarios por centro; tus pacientes ven solo los espacios disponibles.',
      },
      {
        title: 'Teleconsulta',
        text: 'Atiende por video cuando la tengas habilitada, además de la consulta presencial.',
      },
      {
        title: 'Recetas y órdenes',
        text: 'Emite recetas con sello digital y código de validación, y órdenes de laboratorio.',
      },
      {
        title: 'Documentos médicos',
        text: 'Certificados, referimientos e incapacidades desde la misma ficha del paciente.',
      },
      {
        title: 'Equipo de apoyo',
        text: 'Asocia secretarias para confirmar, reagendar y revisar la agenda contigo.',
      },
      {
        title: 'Historial clínico',
        text: 'Consulta historia clínica, signos vitales y alergias del paciente en un solo lugar.',
      },
    ],
    noteTitle: 'Sobre la atención',
    note: 'SaludClick organiza la agenda y los documentos. El diagnóstico, el tratamiento y el seguimiento clínico siguen siendo responsabilidad del profesional que atiende.',
    ctaTitle: 'Abre tu agenda en SaludClick',
    ctaText: 'Solicita acceso, verifica tus credenciales y publica tu perfil.',
    ctaPrimary: 'Solicitar acceso',
    ctaSecondary: 'Escribir al equipo',
  },
  en: {
    eyebrow: 'For doctors',
    title: 'Patients find you, your schedule organizes itself',
    lead: 'Publish your verified profile, set your centers and schedules, and receive bookings without calls. Clinical tools live in the same portal.',
    primary: 'Request access',
    secondary: 'Sign in',
    cardTitle: 'Your onboarding in four steps',
    cardItems: ['Request access', 'We verify your credentials', 'Set up your profile and schedule', 'Receive bookings'],
    stepsEyebrow: 'Onboarding',
    stepsTitle: 'From request to a published schedule',
    steps: [
      {
        title: 'Request access',
        text: 'Complete the registration with your professional details and license number.',
        details: ['Doctor registration form', 'Specialty and care center', 'No application fee'],
      },
      {
        title: 'We verify your credentials',
        text: 'We review your license, national ID and specialty documentation before activating the profile.',
        details: ['Administrative review', 'Identity documents', 'Specialty documentation'],
      },
      {
        title: 'Set up your profile',
        text: 'Add your photo, biography, centers, schedules, prices and accepted insurance.',
        details: ['Public profile with your photo', 'Schedules by center or clinic', 'Price and accepted insurance'],
      },
      {
        title: 'Receive bookings',
        text: 'Patients book from your profile and you see the schedule in your portal.',
        details: ['In-person and telehealth bookings', 'Schedule visible in your portal', 'Support team with assistants'],
      },
    ],
    reqEyebrow: 'Requirements',
    reqTitle: 'What you need to join',
    reqText: 'Verification protects patients and your practice too: published profiles go through administrative review.',
    reqs: ['Valid professional license', 'National ID', 'Specialty documentation', 'Center or clinic where you practice'],
    toolsEyebrow: 'Doctor portal',
    toolsTitle: 'Tools for your daily work',
    tools: [
      {
        title: 'Schedule and availability',
        text: 'Set days and times per center; patients only see the slots that are available.',
      },
      {
        title: 'Telehealth',
        text: 'See patients by video when you enable it, alongside in-person visits.',
      },
      {
        title: 'Prescriptions and orders',
        text: 'Issue prescriptions with a digital seal and verification code, plus lab orders.',
      },
      {
        title: 'Medical documents',
        text: 'Certificates, referrals and medical leave from the same patient record.',
      },
      {
        title: 'Support team',
        text: 'Link assistants to confirm, reschedule and review the schedule with you.',
      },
      {
        title: 'Clinical history',
        text: 'Review clinical history, vital signs and allergies in a single place.',
      },
    ],
    noteTitle: 'About care',
    note: 'SaludClick organizes scheduling and documents. Diagnosis, treatment and clinical follow-up remain the responsibility of the professional providing care.',
    ctaTitle: 'Open your schedule on SaludClick',
    ctaText: 'Request access, verify your credentials and publish your profile.',
    ctaPrimary: 'Request access',
    ctaSecondary: 'Message the team',
  },
};

export default function ParaMedicosPage() {
  const { locale } = useI18n();
  const text = copy[locale === 'en' ? 'en' : 'es'];
  const stepIcons = [Stethoscope, ShieldCheck, Building2, CalendarClock];
  const toolIcons = [CalendarClock, Video, FileText, ClipboardList, Users, BadgeCheck];

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(55rem_30rem_at_85%_0%,rgba(94,196,255,0.22),transparent_62%)]"
          />
          <div className="relative mx-auto grid w-full max-w-[1200px] items-start gap-12 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <Stethoscope className="h-3.5 w-3.5" />
                {text.eyebrow}
              </p>
              <h1 className="mt-5 max-w-[19ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-[#0A2138] dark:text-white">
                {text.title}
              </h1>
              <p className="mt-5 max-w-[56ch] text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.lead}</p>
              <div className="mt-8 flex flex-wrap gap-2.5">
                <Link
                  href="/register?type=doctor"
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#004AAC] px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
                >
                  {text.primary}
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#DBE7F4] px-6 font-semibold text-[#0A2138] transition hover:-translate-y-0.5 hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
                >
                  {text.secondary}
                </Link>
              </div>
            </div>

            <aside className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.1)] dark:border-[#16385A] dark:bg-[#0A2138]">
              <p className="text-sm font-bold text-[#0A2138] dark:text-white">{text.cardTitle}</p>
              <ol className="mt-4 grid gap-3">
                {text.cardItems.map((item, index) => (
                  <li key={item} className="flex items-center gap-3 text-[14.5px] font-semibold text-[#0A2138] dark:text-[#EAF4FF]">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#E8F2FF] text-xs font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                      {index + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>

        <section className="border-b border-[#DBE7F4] bg-white py-20 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.stepsEyebrow}</p>
            <h2 className="mt-2 text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.stepsTitle}</h2>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {text.steps.map((step, index) => {
                const Icon = stepIcons[index] || Stethoscope;
                return (
                  <article
                    key={step.title}
                    className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 transition hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-sm font-bold text-[#5B6F86] dark:text-[#A4B8CD]">0{index + 1}</span>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-[#0A2138] dark:text-white">{step.title}</h3>
                    <p className="mt-2 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{step.text}</p>
                    <ul className="mt-4 grid gap-2 border-t border-[#DBE7F4] pt-4 text-[14px] text-[#5B6F86] dark:border-[#16385A] dark:text-[#A4B8CD]">
                      {step.details.map((detail) => (
                        <li key={detail} className="flex items-start gap-2">
                          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#004AAC] dark:text-[#5EC4FF]" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-20 dark:bg-[#051829]">
          <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.reqEyebrow}</p>
              <h2 className="mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.reqTitle}</h2>
              <p className="mt-3 max-w-[50ch] text-[15.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.reqText}</p>
            </div>
            <div className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.08)] dark:border-[#16385A] dark:bg-[#0A2138]">
              <ul className="grid gap-3 sm:grid-cols-2">
                {text.reqs.map((req) => (
                  <li key={req} className="flex items-start gap-2.5 text-[15px] font-medium text-[#0A2138] dark:text-[#EAF4FF]">
                    <ShieldCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#004AAC] dark:text-[#5EC4FF]" />
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-y border-[#DBE7F4] bg-white py-20 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.toolsEyebrow}</p>
            <h2 className="mt-2 text-balance text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.toolsTitle}</h2>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {text.tools.map((tool, index) => {
                const Icon = toolIcons[index] || Stethoscope;
                return (
                  <article key={tool.title} className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 dark:border-[#16385A] dark:bg-[#0A2138]">
                    <span className="mb-4 grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-lg font-bold text-[#0A2138] dark:text-white">{tool.title}</h3>
                    <p className="mt-2 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{tool.text}</p>
                  </article>
                );
              })}
            </div>

            <p className="mt-8 max-w-[70ch] rounded-[14px] border border-[#DBE7F4] bg-[#F5FAFF] p-5 text-[14px] text-[#5B6F86] dark:border-[#16385A] dark:bg-[#051829] dark:text-[#A4B8CD]">
              <strong className="font-bold text-[#0A2138] dark:text-white">{text.noteTitle}. </strong>
              {text.note}
            </p>
          </div>
        </section>

        <section className="bg-white pb-20 pt-0 dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="flex flex-wrap items-center justify-between gap-8 rounded-[24px] bg-[linear-gradient(120deg,#004AAC_0%,#003A88_45%,#05213F_100%)] p-8 text-white md:p-12">
              <div>
                <h2 className="max-w-[22ch] text-[clamp(1.8rem,3vw,2.4rem)] font-semibold text-white">{text.ctaTitle}</h2>
                <p className="mt-3 max-w-[48ch] text-white/85">{text.ctaText}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/register?type=doctor" className="inline-flex h-12 items-center justify-center rounded-xl bg-[#5EC4FF] px-6 font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#7ED0FF]">
                  {text.ctaPrimary}
                </Link>
                <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/50 px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white/10">
                  {text.ctaSecondary}
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
