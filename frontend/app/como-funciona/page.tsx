'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

const copy = {
  es: {
    eyebrow: 'Cómo funciona',
    title: 'De la búsqueda a la consulta, en tres pasos',
    lead: 'Encuentra al especialista, elige un horario disponible y confirma tu cita. Todo el proceso ocurre en SaludClick, sin llamadas ni esperas.',
    primary: 'Buscar médicos',
    secondary: 'Crear cuenta',
    cardTitle: 'Lo que ves antes de reservar',
    cardItems: [
      'Especialidad y centros donde atiende',
      'Presencial, teleconsulta o ambas modalidades',
      'Valoraciones de pacientes',
      'Precio de la consulta',
      'Disponibilidad real de la agenda',
    ],
    stepsEyebrow: 'Paso a paso',
    stepsTitle: 'Así se agenda una cita',
    steps: [
      {
        title: 'Busca al especialista',
        text: 'Filtra por especialidad o centro de salud, o abre el perfil de un médico que ya conozcas.',
        details: ['Perfiles con exequátur verificado', 'Especialidad y centro visibles', 'Búsqueda por nombre del médico'],
      },
      {
        title: 'Elige día y hora',
        text: 'La disponibilidad viene de la agenda del médico. Si atiende en varios centros, selecciona dónde quieres la cita.',
        details: ['Horarios disponibles según la agenda', 'Selección del centro de atención', 'Precio visible antes de confirmar'],
      },
      {
        title: 'Confirma tu reserva',
        text: 'Con tu cuenta de paciente completas la reserva y recibes la confirmación de la cita en tu panel.',
        details: ['Confirmación al agendar', 'Detalles de la cita en Mis citas', 'Recordatorios por WhatsApp si los activas'],
      },
    ],
    beforeEyebrow: 'Antes de reservar',
    beforeTitle: 'Lo que necesitas tener a mano',
    before: [
      {
        title: 'Una cuenta de paciente',
        text: 'Es gratis y es lo único necesario para reservar. Con ella ves tus citas, recetas y documentos.',
      },
      {
        title: 'Tus datos básicos',
        text: 'Nombre, teléfono y correo para que el centro pueda contactarte si cambia algo en la cita.',
      },
      {
        title: 'Tu seguro médico, si lo tienes',
        text: 'Si lo registras en tu perfil, verás si tu médico lo acepta y el precio asegurado cuando aplique.',
      },
    ],
    afterEyebrow: 'Después de la cita',
    afterTitle: 'Tu información queda ordenada',
    after: [
      {
        title: 'Recetas verificables',
        text: 'Cada receta incluye un código que permite comprobar su autenticidad al imprimirla o presentarla.',
      },
      {
        title: 'Órdenes y documentos',
        text: 'Estudios de laboratorio, certificados y referimientos emitidos por tu médico quedan en tu cuenta.',
      },
      {
        title: 'Historial de citas',
        text: 'Tus atenciones anteriores y sus datos principales, disponibles para la próxima consulta.',
      },
    ],
    proTitle: '¿Eres médico?',
    proText: 'Publica tu perfil verificado, define centros y horarios, y recibe reservas desde tu portal.',
    proCta: 'Ver cómo unirme',
    faqTitle: 'Dudas rápidas',
    faq: [
      {
        q: '¿Necesito una cuenta para agendar?',
        a: 'Puedes buscar médicos sin registrarte. Para reservar, confirmar y ver tu historial necesitas una cuenta de paciente.',
      },
      {
        q: '¿Puedo agendar una teleconsulta?',
        a: 'Sí, cuando el médico la tenga habilitada. En su ficha verás si atiende en línea, en el centro o ambas modalidades.',
      },
      {
        q: '¿Cómo confirmo o cancelo mi cita?',
        a: 'Desde Mis citas puedes confirmar asistencia, reprogramar o cancelar según las políticas del centro.',
      },
    ],
    faqLink: 'Ver todas las preguntas',
    helpLink: 'Ir al centro de ayuda',
    ctaTitle: 'Tu próxima cita empieza con una búsqueda',
    ctaText: 'Encuentra un médico verificado y agenda en minutos.',
    ctaPrimary: 'Buscar médicos',
    ctaSecondary: 'Crear cuenta',
  },
  en: {
    eyebrow: 'How it works',
    title: 'From search to visit, in three steps',
    lead: 'Find the specialist, pick an available time and confirm your appointment. Everything happens in SaludClick, with no calls or waiting.',
    primary: 'Find doctors',
    secondary: 'Create account',
    cardTitle: 'What you see before booking',
    cardItems: [
      'Specialty and centers where they practice',
      'In person, telehealth or both',
      'Patient ratings',
      'Consultation price',
      'Real schedule availability',
    ],
    stepsEyebrow: 'Step by step',
    stepsTitle: 'How an appointment is booked',
    steps: [
      {
        title: 'Search for the specialist',
        text: 'Filter by specialty or health center, or open the profile of a doctor you already know.',
        details: ['Profiles with verified license', 'Specialty and center visible', 'Search by doctor name'],
      },
      {
        title: 'Pick a day and time',
        text: 'Availability comes from the doctor’s schedule. If they work at several centers, choose where you want the visit.',
        details: ['Times available from the schedule', 'Choose the care center', 'Price shown before confirming'],
      },
      {
        title: 'Confirm your booking',
        text: 'With your patient account you complete the booking and get the confirmation in your dashboard.',
        details: ['Confirmation when booking', 'Appointment details in My appointments', 'WhatsApp reminders if you enable them'],
      },
    ],
    beforeEyebrow: 'Before booking',
    beforeTitle: 'What you need to have ready',
    before: [
      {
        title: 'A patient account',
        text: 'It is free and it is all you need to book. It holds your appointments, prescriptions and documents.',
      },
      {
        title: 'Your basic details',
        text: 'Name, phone and email so the center can reach you if something about the visit changes.',
      },
      {
        title: 'Your health insurance, if any',
        text: 'If you add it to your profile, you will see whether your doctor accepts it and the insured price when it applies.',
      },
    ],
    afterEyebrow: 'After the visit',
    afterTitle: 'Your information stays organized',
    after: [
      {
        title: 'Verifiable prescriptions',
        text: 'Every prescription includes a code that proves its authenticity when printed or presented.',
      },
      {
        title: 'Orders and documents',
        text: 'Lab studies, certificates and referrals issued by your doctor stay in your account.',
      },
      {
        title: 'Appointment history',
        text: 'Your past visits and their key details, ready for the next consultation.',
      },
    ],
    proTitle: 'Are you a doctor?',
    proText: 'Publish your verified profile, set centers and schedules, and receive bookings from your portal.',
    proCta: 'See how to join',
    faqTitle: 'Quick answers',
    faq: [
      {
        q: 'Do I need an account to book?',
        a: 'You can search doctors without signing up. To book, confirm and view your history you need a patient account.',
      },
      {
        q: 'Can I book a telehealth visit?',
        a: 'Yes, when the doctor has it enabled. Their profile shows whether they see patients online, in person or both.',
      },
      {
        q: 'How do I confirm or cancel my appointment?',
        a: 'From My appointments you can confirm attendance, reschedule or cancel according to the center’s policies.',
      },
    ],
    faqLink: 'See all questions',
    helpLink: 'Go to the help center',
    ctaTitle: 'Your next visit starts with a search',
    ctaText: 'Find a verified doctor and book in minutes.',
    ctaPrimary: 'Find doctors',
    ctaSecondary: 'Create account',
  },
};

export default function ComoFuncionaPage() {
  const { locale } = useI18n();
  const text = copy[locale === 'en' ? 'en' : 'es'];
  const stepIcons = [Search, CalendarClock, CheckCircle2];

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_10%_6%,rgba(94,196,255,0.2),transparent_62%)]"
          />
          <div className="relative mx-auto grid w-full max-w-[1200px] items-start gap-12 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <Stethoscope className="h-3.5 w-3.5" />
                {text.eyebrow}
              </p>
              <h1 className="mt-5 max-w-[18ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-[#0A2138] dark:text-white">
                {text.title}
              </h1>
              <p className="mt-5 max-w-[56ch] text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.lead}</p>
              <div className="mt-8 flex flex-wrap gap-2.5">
                <Link
                  href="/doctors"
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#004AAC] px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
                >
                  {text.primary}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#DBE7F4] px-6 font-semibold text-[#0A2138] transition hover:-translate-y-0.5 hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
                >
                  {text.secondary}
                </Link>
              </div>
            </div>

            <aside className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.1)] dark:border-[#16385A] dark:bg-[#0A2138]">
              <p className="text-sm font-bold text-[#0A2138] dark:text-white">{text.cardTitle}</p>
              <ul className="mt-4 grid gap-3">
                {text.cardItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">
                    <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#004AAC] dark:text-[#5EC4FF]" />
                    {item}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        <section className="border-b border-[#DBE7F4] bg-white py-20 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.stepsEyebrow}</p>
            <h2 className="mt-2 text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.stepsTitle}</h2>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {text.steps.map((step, index) => {
                const Icon = stepIcons[index] || CheckCircle2;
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
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#004AAC] dark:text-[#5EC4FF]" />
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
          <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-6 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.beforeEyebrow}</p>
              <h2 className="mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.beforeTitle}</h2>
              <div className="mt-7 grid gap-4">
                {text.before.map((item, index) => {
                  const Icon = [Lock, ClipboardList, ShieldCheck][index] || ShieldCheck;
                  return (
                    <article key={item.title} className="flex gap-4 rounded-[16px] border border-[#DBE7F4] bg-white p-5 dark:border-[#16385A] dark:bg-[#0A2138]">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <h3 className="font-bold text-[#0A2138] dark:text-white">{item.title}</h3>
                        <p className="mt-1 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{item.text}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.afterEyebrow}</p>
              <h2 className="mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.afterTitle}</h2>
              <div className="mt-7 grid gap-4">
                {text.after.map((item, index) => {
                  const Icon = [FileText, ClipboardList, CalendarClock][index] || FileText;
                  return (
                    <article key={item.title} className="flex gap-4 rounded-[16px] border border-[#DBE7F4] bg-white p-5 dark:border-[#16385A] dark:bg-[#0A2138]">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <h3 className="font-bold text-[#0A2138] dark:text-white">{item.title}</h3>
                        <p className="mt-1 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{item.text}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#DBE7F4] bg-white py-16 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-6 px-6">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <Stethoscope className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#0A2138] dark:text-white">{text.proTitle}</h2>
                <p className="mt-1 max-w-[60ch] text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.proText}</p>
              </div>
            </div>
            <Link
              href="/para-medicos"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#DBE7F4] px-5 text-sm font-semibold text-[#004AAC] transition hover:-translate-y-0.5 hover:border-[#004AAC] dark:border-[#16385A] dark:text-[#5EC4FF] dark:hover:border-[#5EC4FF]"
            >
              {text.proCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-20 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <h2 className="text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.faqTitle}</h2>
            <div className="mt-8 max-w-[820px] overflow-hidden rounded-[18px] border border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#0A2138]">
              {text.faq.map((item) => (
                <details key={item.q} className="group border-b border-[#DBE7F4] last:border-b-0 dark:border-[#16385A]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16px] font-semibold transition hover:text-[#004AAC] dark:hover:text-[#5EC4FF]">
                    {item.q}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#DBE7F4] text-[#5B6F86] transition group-open:rotate-45 group-open:border-[#004AAC] group-open:text-[#004AAC] dark:border-[#16385A] dark:text-[#A4B8CD] dark:group-open:border-[#5EC4FF] dark:group-open:text-[#5EC4FF]">
                      +
                    </span>
                  </summary>
                  <p className="max-w-[62ch] px-5 pb-5 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{item.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <Link href="/faq" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {text.faqLink}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/ayuda" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {text.helpLink}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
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
                <Link href="/doctors" className="inline-flex h-12 items-center justify-center rounded-xl bg-[#5EC4FF] px-6 font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#7ED0FF]">
                  {text.ctaPrimary}
                </Link>
                <Link href="/register" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/50 px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white/10">
                  {text.ctaSecondary}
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
