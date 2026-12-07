'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  HelpCircle,
  Mail,
  MapPin,
  MessageSquare,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

const SUPPORT_EMAIL = 'francisco.leocadio@saludclick.com.do';

const copy = {
  es: {
    eyebrow: 'Ayuda',
    title: '¿En qué podemos ayudarte?',
    lead: 'Respuestas para pacientes y médicos, y un canal directo con el equipo de SaludClick.',
    cards: [
      {
        title: 'Preguntas frecuentes',
        text: 'Cuentas, citas, teleconsulta, privacidad y validación de médicos.',
        cta: 'Ver preguntas',
        href: '/faq',
      },
      {
        title: 'Cómo funciona',
        text: 'El recorrido completo: búsqueda, reserva y seguimiento de la cita.',
        cta: 'Leer la guía',
        href: '/como-funciona',
      },
      {
        title: 'Para médicos',
        text: 'Alta, verificación de credenciales, agenda y herramientas del portal.',
        cta: 'Ver información',
        href: '/para-medicos',
      },
      {
        title: 'Soporte por correo',
        text: 'Escríbenos si algo no funciona o si tienes dudas sobre tu cuenta.',
        cta: 'Escribir al equipo',
        href: `mailto:${SUPPORT_EMAIL}`,
      },
    ],
    faqTitle: 'Respuestas rápidas',
    faq: [
      {
        q: '¿Necesito una cuenta para buscar médicos?',
        a: 'Puedes explorar médicos desde el listado público. Para agendar citas, ver tu historial, consultar recetas o recibir notificaciones necesitas una cuenta de paciente.',
      },
      {
        q: '¿Qué es SaludClick?',
        a: 'SaludClick es una plataforma para conectar pacientes, médicos y centros de salud. Permite buscar profesionales, agendar citas, gestionar disponibilidad y mantener información médica organizada.',
      },
      {
        q: '¿Cómo se valida un médico?',
        a: 'Las solicitudes médicas pasan por revisión administrativa. Se solicita exequátur, cédula, soporte de especialidad y documentos adicionales para confirmar la identidad y las credenciales.',
      },
      {
        q: '¿Puedo elegir el centro donde quiero ver al médico?',
        a: 'Si el médico atiende en varios centros, al reservar puedes seleccionar el centro disponible para esa cita. La ciudad del centro aparece para ayudarte a elegir.',
      },
      {
        q: '¿SaludClick ofrece diagnósticos médicos?',
        a: 'No. SaludClick facilita la conexión, la agenda y la gestión digital. El diagnóstico, el tratamiento y el seguimiento clínico corresponden al profesional de salud que atiende al paciente.',
      },
      {
        q: '¿Mis datos están protegidos?',
        a: 'La plataforma organiza la información para que solo usuarios autorizados relacionados con tu atención puedan acceder a los datos necesarios.',
      },
    ],
    faqLink: 'Ver todas las preguntas',
    supportEyebrow: 'Soporte',
    supportTitle: 'Canales de contacto',
    support: [
      {
        title: 'Correo',
        text: SUPPORT_EMAIL,
        cta: 'Enviar correo',
        href: `mailto:${SUPPORT_EMAIL}`,
      },
      {
        title: 'Formulario de contacto',
        text: 'Para soporte, solicitudes médicas, centros de salud y alianzas.',
        cta: 'Ir al formulario',
        href: '/contact',
      },
      {
        title: 'Ubicación',
        text: 'República Dominicana.',
        cta: 'Ver contacto',
        href: '/contact',
      },
    ],
    patientsTitle: 'Para pacientes',
    patientsText: 'Crea tu cuenta, busca un médico verificado y revisa tus citas, recetas y documentos desde tu panel.',
    patientsCta: 'Crear cuenta',
    doctorsTitle: 'Para médicos',
    doctorsText: 'Solicita acceso, verifica tus credenciales y configura tu perfil, centros y horarios.',
    doctorsCta: 'Solicitar acceso',
    ctaTitle: '¿No encuentras lo que buscas?',
    ctaText: 'Cuéntanos qué necesitas y te respondemos por correo.',
    ctaPrimary: 'Contactar al equipo',
    ctaSecondary: 'Ir al inicio',
  },
  en: {
    eyebrow: 'Help',
    title: 'How can we help you?',
    lead: 'Answers for patients and doctors, plus a direct channel to the SaludClick team.',
    cards: [
      {
        title: 'Frequently asked questions',
        text: 'Accounts, appointments, telehealth, privacy and doctor verification.',
        cta: 'See questions',
        href: '/faq',
      },
      {
        title: 'How it works',
        text: 'The full journey: search, booking and follow-up on your appointment.',
        cta: 'Read the guide',
        href: '/como-funciona',
      },
      {
        title: 'For doctors',
        text: 'Onboarding, credential verification, schedule and portal tools.',
        cta: 'View information',
        href: '/para-medicos',
      },
      {
        title: 'Email support',
        text: 'Write to us if something is not working or you have questions about your account.',
        cta: 'Email the team',
        href: `mailto:${SUPPORT_EMAIL}`,
      },
    ],
    faqTitle: 'Quick answers',
    faq: [
      {
        q: 'Do I need an account to search for doctors?',
        a: 'You can explore doctors from the public directory. To book appointments, view your records, check prescriptions or receive notifications, you need a patient account.',
      },
      {
        q: 'What is SaludClick?',
        a: 'SaludClick is a platform that connects patients, doctors and health centers. It lets you search for professionals, book appointments, manage availability and keep medical information organized.',
      },
      {
        q: 'How is a doctor verified?',
        a: 'Medical applications go through administrative review. We request a professional license, national ID, specialty documentation and additional documents to confirm identity and credentials.',
      },
      {
        q: 'Can I choose the center where I want to see the doctor?',
        a: 'If a doctor works at several centers, you can select the available center when booking. The center city is shown to help you choose.',
      },
      {
        q: 'Does SaludClick provide medical diagnoses?',
        a: 'No. SaludClick facilitates connection, scheduling and digital management. Diagnosis, treatment and clinical follow-up belong to the healthcare professional treating the patient.',
      },
      {
        q: 'Is my data protected?',
        a: 'The platform organizes information so that only authorized users involved in your care can access the data they need.',
      },
    ],
    faqLink: 'See all questions',
    supportEyebrow: 'Support',
    supportTitle: 'Contact channels',
    support: [
      {
        title: 'Email',
        text: SUPPORT_EMAIL,
        cta: 'Send email',
        href: `mailto:${SUPPORT_EMAIL}`,
      },
      {
        title: 'Contact form',
        text: 'For support, medical requests, health centers and partnerships.',
        cta: 'Open the form',
        href: '/contact',
      },
      {
        title: 'Location',
        text: 'Dominican Republic.',
        cta: 'See contact details',
        href: '/contact',
      },
    ],
    patientsTitle: 'For patients',
    patientsText: 'Create your account, find a verified doctor and review your appointments, prescriptions and documents from your dashboard.',
    patientsCta: 'Create account',
    doctorsTitle: 'For doctors',
    doctorsText: 'Request access, verify your credentials and set up your profile, centers and schedules.',
    doctorsCta: 'Request access',
    ctaTitle: 'Did not find what you need?',
    ctaText: 'Tell us what you need and we will reply by email.',
    ctaPrimary: 'Message the team',
    ctaSecondary: 'Go to home',
  },
};

export default function AyudaPage() {
  const { locale } = useI18n();
  const text = copy[locale === 'en' ? 'en' : 'es'];
  const cardIcons = [HelpCircle, BookOpen, Stethoscope, Mail];
  const supportIcons = [Mail, MessageSquare, MapPin];

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_12%_8%,rgba(94,196,255,0.2),transparent_62%)]"
          />
          <div className="relative mx-auto w-full max-w-[1200px] px-6 py-16 text-center lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
              <HelpCircle className="h-3.5 w-3.5" />
              {text.eyebrow}
            </p>
            <h1 className="mx-auto mt-5 max-w-[20ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-[#0A2138] dark:text-white">
              {text.title}
            </h1>
            <p className="mx-auto mt-5 max-w-[58ch] text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.lead}</p>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {text.cards.map((card, index) => {
                const Icon = cardIcons[index] || HelpCircle;
                return (
                  <Link
                    key={card.title}
                    href={card.href}
                    className="group flex flex-col rounded-[18px] border border-[#DBE7F4] bg-white p-6 transition hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]"
                  >
                    <span className="mb-4 grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h2 className="text-lg font-bold text-[#0A2138] dark:text-white">{card.title}</h2>
                    <p className="mt-2 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{card.text}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAC] transition group-hover:gap-2.5 dark:text-[#5EC4FF]">
                      {card.cta}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-[#DBE7F4] bg-white py-20 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <h2 className="text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.faqTitle}</h2>
            <div className="mt-8 max-w-[860px] overflow-hidden rounded-[18px] border border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#0A2138]">
              {text.faq.map((item) => (
                <details key={item.q} className="group border-b border-[#DBE7F4] last:border-b-0 dark:border-[#16385A]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16px] font-semibold transition hover:text-[#004AAC] dark:hover:text-[#5EC4FF]">
                    {item.q}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#DBE7F4] text-[#5B6F86] transition group-open:rotate-45 group-open:border-[#004AAC] group-open:text-[#004AAC] dark:border-[#16385A] dark:text-[#A4B8CD] dark:group-open:border-[#5EC4FF] dark:group-open:text-[#5EC4FF]">
                      +
                    </span>
                  </summary>
                  <p className="max-w-[68ch] px-5 pb-5 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{item.a}</p>
                </details>
              ))}
            </div>
            <Link href="/faq" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
              {text.faqLink}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-20 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.supportEyebrow}</p>
            <h2 className="mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)] font-semibold tracking-tight text-[#0A2138] dark:text-white">{text.supportTitle}</h2>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {text.support.map((channel, index) => {
                const Icon = supportIcons[index] || Mail;
                return (
                  <a
                    key={channel.title}
                    href={channel.href}
                    className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 transition hover:border-[#004AAC] dark:border-[#16385A] dark:bg-[#0A2138] dark:hover:border-[#5EC4FF]"
                  >
                    <Icon className="mb-4 h-6 w-6 text-[#004AAC] dark:text-[#5EC4FF]" />
                    <h3 className="font-bold text-[#0A2138] dark:text-white">{channel.title}</h3>
                    <p className="mt-1.5 break-words text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{channel.text}</p>
                    <span className="mt-4 inline-block text-sm font-semibold text-[#004AAC] dark:text-[#5EC4FF]">{channel.cta}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-t border-[#DBE7F4] bg-white py-16 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-6 md:grid-cols-2">
            <article className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 dark:border-[#16385A] dark:bg-[#0A2138]">
              <span className="mb-3 grid h-10 w-10 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <UserRound className="h-[18px] w-[18px]" />
              </span>
              <h2 className="text-lg font-bold text-[#0A2138] dark:text-white">{text.patientsTitle}</h2>
              <p className="mt-2 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.patientsText}</p>
              <Link href="/register" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {text.patientsCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </article>

            <article className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 dark:border-[#16385A] dark:bg-[#0A2138]">
              <span className="mb-3 grid h-10 w-10 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <Stethoscope className="h-[18px] w-[18px]" />
              </span>
              <h2 className="text-lg font-bold text-[#0A2138] dark:text-white">{text.doctorsTitle}</h2>
              <p className="mt-2 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.doctorsText}</p>
              <Link href="/register?type=doctor" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {text.doctorsCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          </div>
        </section>

        <section className="bg-white pb-20 pt-0 dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="flex flex-wrap items-center justify-between gap-8 rounded-[24px] bg-[linear-gradient(120deg,#004AAC_0%,#003A88_45%,#05213F_100%)] p-8 text-white md:p-12">
              <div>
                <h2 className="max-w-[24ch] text-[clamp(1.8rem,3vw,2.4rem)] font-semibold text-white">{text.ctaTitle}</h2>
                <p className="mt-3 max-w-[48ch] text-white/85">{text.ctaText}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-xl bg-[#5EC4FF] px-6 font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#7ED0FF]">
                  {text.ctaPrimary}
                </Link>
                <Link href="/" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/50 px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white/10">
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
