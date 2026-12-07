'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/i18n';
import { doctorAPI } from '@/utils/api';
import { formatDoctorName } from '@/utils/names';
import { absoluteUrl } from '@/lib/seo';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';

type Doctor = {
  id: string;
  first_name?: string;
  last_name?: string;
  avatar?: string | null;
  specialties?: string[];
  health_center_name?: string;
  city?: string;
  consultation_price?: string | number | null;
  featured_on_home?: boolean;
  average_rating?: string | number | null;
};

type HealthCenter = {
  id: string;
  name: string;
  city?: string;
};

const copy = {
  es: {
    hero: {
      eyebrow: 'Agenda médica en línea',
      title: 'Encuentra tu médico y agenda en minutos',
      lead: 'Busca por especialidad o centro de salud, elige el horario que te conviene y recibe la confirmación al instante.',
      specialty: 'Especialidad',
      allSpecialties: 'Todas las especialidades',
      center: 'Centro de salud',
      allCenters: 'Todos los centros',
      search: 'Buscar médicos',
      helper: 'O',
      helperLink: 'explora todos los médicos disponibles',
      trust: [
        'Perfiles verificados con exequátur',
        'Datos protegidos',
        'Cancela o reprograma cuando lo necesites',
      ],
      pro: '¿Eres médico?',
      proLink: 'Únete a SaludClick',
      verified: 'Verificado',
      from: 'Consulta desde',
      availability: 'Próxima disponibilidad al agendar',
      profileCta: 'Ver perfil y disponibilidad',
      steps: ['Busca por especialidad o centro', 'Elige el horario que te conviene', 'Confirma y recibe el recordatorio'],
      stepsTitle: 'Reserva en 3 pasos',
    },
    how: {
      eyebrow: 'Cómo funciona',
      title: 'Tres pasos y listo',
      sub: 'Sin llamadas ni esperas: todo el proceso ocurre en la misma pantalla.',
      steps: [
        { title: 'Busca', text: 'Filtra por especialidad, centro o nombre del médico.' },
        { title: 'Elige tu horario', text: 'Consulta la disponibilidad real y selecciona el día y la hora.' },
        { title: 'Confirma', text: 'Recibe la confirmación y los recordatorios de tu cita.' },
      ],
      link: 'Buscar médicos',
    },
    specialties: {
      eyebrow: 'Especialidades',
      title: 'Encuentra la atención que necesitas',
      sub: 'Filtra por el área médica y agenda con el especialista que mejor encaje.',
      link: 'Ver todos los médicos',
    },
    featured: {
      eyebrow: 'Médicos destacados',
      title: 'Agenda con profesionales verificados',
      sub: 'Perfiles con especialidad, centro y valoraciones reales.',
      cta: 'Ver disponibilidad',
    },
    trust: {
      eyebrow: 'Confianza y seguridad',
      title: 'Tu información médica, protegida',
      items: [
        { title: 'Médicos verificados', text: 'Revisamos el exequátur y la especialidad de cada profesional antes de publicar su perfil.' },
        { title: 'Datos protegidos', text: 'Tu historial, recetas y datos de seguro solo los ve el personal autorizado de tu atención.' },
        { title: 'Recetas verificables', text: 'Cada receta incluye un código que permite comprobar su autenticidad.' },
      ],
    },
    faq: {
      eyebrow: 'Antes de empezar',
      title: 'Preguntas frecuentes',
      link: 'Ver todas las preguntas',
      items: [
        {
          question: '¿Necesito una cuenta para agendar?',
          answer: 'Puedes buscar médicos sin registrarte. Para reservar, confirmar y ver tu historial necesitas una cuenta de paciente.',
        },
        {
          question: '¿Puedo agendar una teleconsulta?',
          answer: 'Sí, cuando el médico la tenga habilitada. En su ficha verás si atiende en línea, en el centro o ambas modalidades.',
        },
        {
          question: '¿Cómo confirmo o cancelo mi cita?',
          answer: 'Desde Mis citas puedes confirmar asistencia, reprogramar o cancelar según las políticas del centro.',
        },
        {
          question: '¿Quién puede ver mis datos?',
          answer: 'Solo tú y el personal autorizado de tu cita. Tus datos no se muestran públicamente.',
        },
      ],
    },
    cta: {
      title: 'Tu próxima cita empieza aquí',
      sub: 'Crea tu cuenta gratis y agenda con un médico verificado.',
      primary: 'Crear cuenta gratis',
      secondary: 'Ya tengo cuenta',
    },
  },
  en: {
    hero: {
      eyebrow: 'Online medical scheduling',
      title: 'Find your doctor and book in minutes',
      lead: 'Search by specialty or health center, pick the time that works for you, and get instant confirmation.',
      specialty: 'Specialty',
      allSpecialties: 'All specialties',
      center: 'Health center',
      allCenters: 'All centers',
      search: 'Search doctors',
      helper: 'Or',
      helperLink: 'browse all available doctors',
      trust: ['Verified profiles', 'Protected data', 'Reschedule anytime'],
      pro: 'Are you a doctor?',
      proLink: 'Join SaludClick',
      verified: 'Verified',
      from: 'Consultation from',
      availability: 'Next availability when booking',
      profileCta: 'View profile and availability',
      steps: ['Search by specialty or center', 'Pick the time that works for you', 'Confirm and get reminders'],
      stepsTitle: 'Book in 3 steps',
    },
    how: {
      eyebrow: 'How it works',
      title: 'Three steps and you are set',
      sub: 'No calls or waiting: the whole process happens on one screen.',
      steps: [
        { title: 'Search', text: 'Filter by specialty, health center or doctor name.' },
        { title: 'Pick your time', text: 'Check real availability and choose the day and time.' },
        { title: 'Confirm', text: 'Get the confirmation and reminders for your visit.' },
      ],
      link: 'Find doctors',
    },
    specialties: {
      eyebrow: 'Specialties',
      title: 'Find the care you need',
      sub: 'Filter by medical area and book with the specialist that fits you best.',
      link: 'View all doctors',
    },
    featured: {
      eyebrow: 'Featured doctors',
      title: 'Book with verified professionals',
      sub: 'Profiles with specialty, center and real ratings.',
      cta: 'View availability',
    },
    trust: {
      eyebrow: 'Trust and security',
      title: 'Your medical information, protected',
      items: [
        { title: 'Verified doctors', text: 'We review every professional’s license and specialty before publishing their profile.' },
        { title: 'Protected data', text: 'Your history, prescriptions and insurance data are only seen by authorized staff in your care.' },
        { title: 'Verifiable prescriptions', text: 'Every prescription includes a code that proves its authenticity.' },
      ],
    },
    faq: {
      eyebrow: 'Before you start',
      title: 'Frequently asked questions',
      link: 'See all questions',
      items: [
        {
          question: 'Do I need an account to book?',
          answer: 'You can search doctors without signing up. To book, confirm and view your history you need a patient account.',
        },
        {
          question: 'Can I book a telehealth visit?',
          answer: 'Yes, when the doctor has it enabled. Their profile shows whether they see patients online, in person or both.',
        },
        {
          question: 'How do I confirm or cancel my appointment?',
          answer: 'From My appointments you can confirm attendance, reschedule or cancel according to the center’s policies.',
        },
        {
          question: 'Who can see my data?',
          answer: 'Only you and the authorized staff for your appointment. Your data is never shown publicly.',
        },
      ],
    },
    cta: {
      title: 'Your next visit starts here',
      sub: 'Create your free account and book with a verified doctor.',
      primary: 'Create free account',
      secondary: 'I already have an account',
    },
  },
};

export default function HomeView() {
  const { locale } = useI18n();
  const text = copy[locale === 'en' ? 'en' : 'es'];
  const router = useRouter();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [healthCenters, setHealthCenters] = useState<HealthCenter[]>([]);
  const [specialty, setSpecialty] = useState('');
  const [healthCenter, setHealthCenter] = useState('');

  useEffect(() => {
    let active = true;

    doctorAPI
      .list({ limit: 60 })
      .then((response) => {
        if (active) setDoctors(response.data || []);
      })
      .catch(() => {
        if (active) setDoctors([]);
      });

    doctorAPI
      .listHealthCenters()
      .then((response) => {
        if (active) setHealthCenters(response.data || []);
      })
      .catch(() => {
        if (active) setHealthCenters([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const specialties = useMemo(() => {
    const values = new Set<string>();
    doctors.forEach((doctor) => {
      (doctor.specialties || []).forEach((value) => values.add(value));
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [doctors]);

  const featuredDoctors = useMemo(() => {
    if (!doctors.length) return [];
    const featured = doctors.filter((doctor) => doctor.featured_on_home);
    const rest = doctors
      .filter((doctor) => !doctor.featured_on_home)
      .sort((a, b) => Number(b.average_rating || 0) - Number(a.average_rating || 0));
    return [...featured, ...rest].slice(0, 3);
  }, [doctors]);

  const heroDoctor = featuredDoctors[0];

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (specialty) params.set('specialty', specialty);
    if (healthCenter) params.set('healthCenter', healthCenter);
    const query = params.toString();
    router.push(`/doctors${query ? `?${query}` : ''}`);
  };

  const priceLabel = (doctor: Doctor) => {
    const value = Number(doctor.consultation_price);
    return Number.isFinite(value) && value > 0 ? `$${value.toLocaleString('en-US')}` : null;
  };

  const doctorLocation = (doctor: Doctor) =>
    [doctor.health_center_name, doctor.city].filter(Boolean).join(' · ');

  const heroSteps = (
    <ol className="grid gap-2.5 px-1 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
      {text.hero.steps.map((step, index) => (
        <li key={step} className="flex items-center gap-2.5">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E8F2FF] text-xs font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
            {index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );

  return (
    <div className="home-page min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'MedicalOrganization',
                '@id': `${absoluteUrl('/')}#organization`,
                name: 'SaludClick',
                description: 'Plataforma de salud digital que conecta pacientes con médicos y centros de salud.',
                url: absoluteUrl('/'),
                logo: absoluteUrl('/saludclick.png'),
                areaServed: {
                  '@type': 'Country',
                  name: 'República Dominicana',
                },
              },
              {
                '@type': 'WebSite',
                '@id': `${absoluteUrl('/')}#website`,
                name: 'SaludClick',
                url: absoluteUrl('/'),
                inLanguage: locale === 'en' ? 'en' : 'es-DO',
                publisher: { '@id': `${absoluteUrl('/')}#organization` },
              },
              {
                '@type': 'FAQPage',
                mainEntity: text.faq.items.map((faq) => ({
                  '@type': 'Question',
                  name: faq.question,
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: faq.answer,
                  },
                })),
              },
            ],
          }),
        }}
      />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&display=swap"
        rel="stylesheet"
      />

      <style>{`
        .home-page h1, .home-page h2, .home-page h3 { font-family: 'Poppins', Inter, system-ui, sans-serif; letter-spacing: -0.02em; }
        .home-hero {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(60rem 30rem at 12% 8%, rgba(94, 196, 255, 0.22), transparent 62%),
            #F5FAFF;
        }
        .dark .home-hero {
          background:
            radial-gradient(60rem 30rem at 12% 8%, rgba(94, 196, 255, 0.16), transparent 62%),
            #051829;
        }
        .home-hero::before,
        .home-hero::after {
          content: '';
          position: absolute;
          z-index: 0;
          border-radius: 999px;
          filter: blur(70px);
          pointer-events: none;
        }
        .home-hero::before {
          width: 460px; height: 460px; right: -120px; top: -150px;
          background: radial-gradient(circle, rgba(94, 196, 255, 0.45), transparent 65%);
          animation: heroDrift 14s ease-in-out infinite;
        }
        .home-hero::after {
          width: 380px; height: 380px; left: -140px; bottom: -180px;
          background: radial-gradient(circle, rgba(0, 74, 172, 0.14), transparent 65%);
          animation: heroDrift 18s ease-in-out infinite reverse;
        }
        @keyframes heroDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(18px, -22px, 0) scale(1.06); }
        }
        @keyframes heroRise {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          6% { transform: scale(1.1); }
          12% { transform: scale(1); }
          18% { transform: scale(1.06); }
          26% { transform: scale(1); }
        }
        @keyframes gradientShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes softPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(94, 196, 255, 0.5); }
          70% { box-shadow: 0 0 0 9px rgba(94, 196, 255, 0); }
        }
        .hero-rise { animation: heroRise 700ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .brand-heart { animation: heartbeat 4.2s ease-in-out infinite; transform-origin: center; }
        .cta-gradient {
          background: linear-gradient(120deg, #004AAC 0%, #003A88 45%, #05213F 100%);
          background-size: 180% 180%;
          animation: gradientShift 18s ease infinite;
        }
        .verified-dot::after {
          content: '';
          position: absolute; top: 50%; right: -4px; width: 6px; height: 6px; margin-top: -3px;
          border-radius: 999px; background: #5EC4FF;
          animation: softPulse 2.8s ease-out infinite;
        }
        @supports (animation-timeline: view()) {
          .reveal {
            animation: heroRise linear both;
            animation-timeline: view();
            animation-range: entry 5% entry 45%;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .home-hero::before, .home-hero::after, .hero-rise, .brand-heart, .cta-gradient, .reveal, .verified-dot::after {
            animation: none !important;
          }
        }
      `}</style>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-[#004AAC] focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>

      <PublicNavbar />

      <main id="main-content">
        <section className="home-hero">
          <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-14 px-6 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-[72px]">
            <div>
              <p className="hero-rise mb-3.5 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]" style={{ animationDelay: '60ms' }}>
                {text.hero.eyebrow}
              </p>
              <h1 className="hero-rise max-w-[15ch] text-[clamp(2.1rem,4.4vw,3.5rem)] font-semibold leading-[1.08] text-[#0A2138] dark:text-white" style={{ animationDelay: '130ms' }}>
                {text.hero.title}
              </h1>
              <p className="hero-rise mt-5 max-w-[52ch] text-[17.5px] text-[#5B6F86] dark:text-[#A4B8CD]" style={{ animationDelay: '210ms' }}>
                {text.hero.lead}
              </p>

              <form
                onSubmit={handleSearch}
                className="hero-rise mt-8 grid gap-3.5 rounded-[20px] border border-[#DBE7F4] bg-white p-4 shadow-[0_16px_40px_rgba(0,74,172,0.12)] transition focus-within:border-[#5EC4FF] focus-within:shadow-[0_18px_44px_rgba(0,74,172,0.16)] dark:border-[#16385A] dark:bg-[#0A2138] sm:grid-cols-2"
                style={{ animationDelay: '290ms' }}
              >
                <div className="grid gap-1.5">
                  <label htmlFor="home-specialty" className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#5B6F86] dark:text-[#A4B8CD]">
                    {text.hero.specialty}
                  </label>
                  <select
                    id="home-specialty"
                    value={specialty}
                    onChange={(event) => setSpecialty(event.target.value)}
                    className="h-12 w-full rounded-xl border border-[#DBE7F4] bg-[#F5FAFF] px-3 text-[15px] text-[#0A2138] outline-none transition focus:border-[#5EC4FF] focus:ring-2 focus:ring-[#5EC4FF]/30 dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#EAF4FF]"
                  >
                    <option value="">{text.hero.allSpecialties}</option>
                    {specialties.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="home-center" className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#5B6F86] dark:text-[#A4B8CD]">
                    {text.hero.center}
                  </label>
                  <select
                    id="home-center"
                    value={healthCenter}
                    onChange={(event) => setHealthCenter(event.target.value)}
                    className="h-12 w-full rounded-xl border border-[#DBE7F4] bg-[#F5FAFF] px-3 text-[15px] text-[#0A2138] outline-none transition focus:border-[#5EC4FF] focus:ring-2 focus:ring-[#5EC4FF]/30 dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#EAF4FF]"
                  >
                    <option value="">{text.hero.allCenters}</option>
                    {healthCenters.map((center) => (
                      <option key={center.id} value={center.id}>{center.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#004AAC] text-[15px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF] sm:col-span-2"
                >
                  <Search className="h-[18px] w-[18px]" />
                  {text.hero.search}
                </button>

                <p className="text-[13.5px] text-[#5B6F86] dark:text-[#A4B8CD] sm:col-span-2">
                  {text.hero.helper}{' '}
                  <Link href="/doctors" className="font-semibold text-[#004AAC] underline underline-offset-4 dark:text-[#5EC4FF]">
                    {text.hero.helperLink}
                  </Link>
                </p>
              </form>

              <ul className="hero-rise mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-[#5B6F86] dark:text-[#A4B8CD]" style={{ animationDelay: '370ms' }}>
                {text.hero.trust.map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-[15px] w-[15px] shrink-0 text-[#0B76B7] dark:text-[#66D0FF]" />
                    {item}
                  </li>
                ))}
              </ul>

              <p className="hero-rise mt-5 text-sm text-[#5B6F86] dark:text-[#A4B8CD]" style={{ animationDelay: '440ms' }}>
                {text.hero.pro}{' '}
                <Link href="/register?type=doctor" className="font-semibold text-[#004AAC] underline underline-offset-4 dark:text-[#5EC4FF]">
                  {text.hero.proLink}
                </Link>
              </p>
            </div>

            <aside
              className="hero-rise grid gap-4"
              aria-label={heroDoctor ? text.featured.eyebrow : text.hero.stepsTitle}
              style={{ animationDelay: '300ms' }}
            >
              {heroDoctor ? (
                <>
                  <div className="rounded-[22px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.12)] transition hover:border-[#5EC4FF]/50 hover:shadow-[0_22px_54px_rgba(0,74,172,0.18)] dark:border-[#16385A] dark:bg-[#0A2138]">
                    <div className="flex flex-wrap items-start gap-3.5">
                      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#E8F2FF] text-lg font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        {heroDoctor.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={heroDoctor.avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          `${heroDoctor.first_name?.[0] || 'D'}${heroDoctor.last_name?.[0] || ''}`
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-lg font-bold">{formatDoctorName(heroDoctor.first_name, heroDoctor.last_name)}</p>
                        <p className="text-sm font-semibold text-[#004AAC] dark:text-[#5EC4FF]">
                          {heroDoctor.specialties?.[0] || text.featured.eyebrow}
                        </p>
                      </div>
                      <span className="verified-dot relative ml-auto inline-flex items-center gap-1 rounded-full bg-[#E8F2FF] px-2.5 py-1 text-[11.5px] font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {text.hero.verified}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-2 text-sm text-[#5B6F86] dark:text-[#A4B8CD]">
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                        {doctorLocation(heroDoctor) || text.featured.eyebrow}
                      </p>
                      <p className="flex items-start gap-2">
                        <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
                        {text.hero.availability}
                      </p>
                    </div>

                    {priceLabel(heroDoctor) && (
                      <div className="mt-4 flex items-baseline justify-between border-t border-[#DBE7F4] pt-3.5 dark:border-[#16385A]">
                        <span className="text-[13px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.hero.from}</span>
                        <strong className="text-xl">{priceLabel(heroDoctor)}</strong>
                      </div>
                    )}

                    <Link
                      href={`/doctors/${heroDoctor.id}`}
                      className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#004AAC] text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
                    >
                      {text.hero.profileCta}
                    </Link>
                  </div>

                  {heroSteps}
                </>
              ) : (
                <div className="rounded-[22px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]">
                  <p className="text-sm font-bold text-[#0A2138] dark:text-white">{text.hero.stepsTitle}</p>
                  <div className="mt-4">{heroSteps}</div>
                  <Link
                    href="/doctors"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]"
                  >
                    {text.how.link}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </aside>
          </div>
        </section>

        <section id="como-funciona" className="border-b border-[#DBE7F4] bg-white py-24 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="reveal max-w-[640px]">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.how.eyebrow}</p>
              <h2 className="text-[clamp(1.9rem,3vw,2.4rem)] font-semibold text-[#0A2138] dark:text-white">{text.how.title}</h2>
              <p className="mt-3.5 text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.how.sub}</p>
            </div>

            <div className="reveal mt-11 grid gap-5 md:grid-cols-3">
              {text.how.steps.map((step, index) => (
                <article
                  key={step.title}
                  className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 transition hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]"
                >
                  <span className="mb-4 grid h-9 w-9 place-items-center rounded-full bg-[#E8F2FF] text-sm font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                    {index + 1}
                  </span>
                  <h3 className="text-xl font-bold text-[#0A2138] dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{step.text}</p>
                </article>
              ))}
            </div>

            <Link href="/doctors" className="reveal mt-7 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
              {text.how.link}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {specialties.length > 0 && (
          <section id="especialidades" className="bg-[#F5FAFF] py-24 dark:bg-[#051829]">
            <div className="mx-auto w-full max-w-[1200px] px-6">
              <div className="reveal max-w-[640px]">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.specialties.eyebrow}</p>
                <h2 className="text-[clamp(1.9rem,3vw,2.4rem)] font-semibold text-[#0A2138] dark:text-white">{text.specialties.title}</h2>
                <p className="mt-3.5 text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.specialties.sub}</p>
              </div>

              <div className="reveal mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {specialties.map((item) => (
                  <Link
                    key={item}
                    href={`/doctors?specialty=${encodeURIComponent(item)}`}
                    className="group flex items-center gap-3 rounded-[14px] border border-[#DBE7F4] bg-white px-4 py-4 text-[15px] font-semibold transition hover:translate-x-1 hover:border-[#004AAC] hover:bg-[#E8F2FF] dark:border-[#16385A] dark:bg-[#0A2138] dark:hover:bg-[#0D2C47]"
                  >
                    <Stethoscope className="h-5 w-5 shrink-0 text-[#004AAC] dark:text-[#5EC4FF]" />
                    {item}
                    <ArrowRight className="ml-auto h-4 w-4 text-[#5B6F86] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>

              <Link href="/doctors" className="reveal mt-7 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {text.specialties.link}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}

        {featuredDoctors.length > 0 && (
          <section id="medicos" className="border-y border-[#DBE7F4] bg-white py-24 dark:border-[#16385A] dark:bg-[#03101D]">
            <div className="mx-auto w-full max-w-[1200px] px-6">
              <div className="reveal max-w-[640px]">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.featured.eyebrow}</p>
                <h2 className="text-[clamp(1.9rem,3vw,2.4rem)] font-semibold text-[#0A2138] dark:text-white">{text.featured.title}</h2>
                <p className="mt-3.5 text-[17px] text-[#5B6F86] dark:text-[#A4B8CD]">{text.featured.sub}</p>
              </div>

              <div className="reveal mt-11 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featuredDoctors.map((doctor) => (
                  <article
                    key={doctor.id}
                    className="flex flex-col rounded-[18px] border border-[#DBE7F4] bg-white p-5 transition hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-[#E8F2FF] font-bold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                        {doctor.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={doctor.avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          `${doctor.first_name?.[0] || 'D'}${doctor.last_name?.[0] || ''}`
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[16.5px] font-bold">{formatDoctorName(doctor.first_name, doctor.last_name)}</p>
                        <p className="text-[13.5px] font-semibold text-[#004AAC] dark:text-[#5EC4FF]">
                          {doctor.specialties?.[0] || text.featured.eyebrow}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 flex items-start gap-2 text-[13.5px] text-[#5B6F86] dark:text-[#A4B8CD]">
                      <MapPin className="mt-0.5 h-[15px] w-[15px] shrink-0" />
                      {doctorLocation(doctor) || text.featured.eyebrow}
                    </p>

                    <div className="mt-auto pt-5">
                      <p className="mb-2.5 text-[13px] text-[#5B6F86] dark:text-[#A4B8CD]">
                        {text.hero.from}{' '}
                        <strong className="text-base text-[#0A2138] dark:text-white">{priceLabel(doctor) || '—'}</strong>
                      </p>
                      <Link
                        href={`/doctors/${doctor.id}`}
                        className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#004AAC] text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
                      >
                        {text.featured.cta}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="bg-[#F5FAFF] py-24 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="reveal max-w-[640px]">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.trust.eyebrow}</p>
              <h2 className="text-[clamp(1.9rem,3vw,2.4rem)] font-semibold text-[#0A2138] dark:text-white">{text.trust.title}</h2>
            </div>
            <div className="reveal mt-11 grid gap-8 md:grid-cols-3">
              {text.trust.items.map((item, index) => {
                const Icon = [ShieldCheck, Lock, CalendarCheck][index] || ShieldCheck;
                return (
                  <div key={item.title}>
                    <span className="mb-4 grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-lg font-bold text-[#0A2138] dark:text-white">{item.title}</h3>
                    <p className="mt-2 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD]">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-[#DBE7F4] bg-white py-24 dark:border-[#16385A] dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="reveal max-w-[640px]">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:text-[#5EC4FF]">{text.faq.eyebrow}</p>
              <h2 className="text-[clamp(1.9rem,3vw,2.4rem)] font-semibold text-[#0A2138] dark:text-white">{text.faq.title}</h2>
            </div>

            <div className="reveal mt-10 max-w-[820px] overflow-hidden rounded-[18px] border border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#0A2138]">
              {text.faq.items.map((item) => (
                <details key={item.question} className="group border-b border-[#DBE7F4] last:border-b-0 dark:border-[#16385A]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16.5px] font-semibold transition hover:text-[#004AAC] dark:hover:text-[#5EC4FF] sm:px-6">
                    {item.question}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#DBE7F4] text-[#5B6F86] transition group-open:rotate-45 group-open:border-[#004AAC] group-open:text-[#004AAC] dark:border-[#16385A] dark:text-[#A4B8CD] dark:group-open:border-[#5EC4FF] dark:group-open:text-[#5EC4FF]">
                      +
                    </span>
                  </summary>
                  <p className="max-w-[62ch] px-5 pb-5 text-[15px] text-[#5B6F86] dark:text-[#A4B8CD] sm:px-6">{item.answer}</p>
                </details>
              ))}
            </div>

            <Link href="/faq" className="reveal mt-7 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
              {text.faq.link}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="bg-white pb-24 pt-0 dark:bg-[#03101D]">
          <div className="mx-auto w-full max-w-[1200px] px-6">
            <div className="cta-gradient reveal flex flex-wrap items-center justify-between gap-8 rounded-[24px] p-8 text-white md:p-12">
              <div>
                <h2 className="max-w-[20ch] text-[clamp(1.9rem,3vw,2.5rem)] font-semibold text-white">{text.cta.title}</h2>
                <p className="mt-3 max-w-[48ch] text-white/85">{text.cta.sub}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/register" className="inline-flex h-12 items-center justify-center rounded-xl bg-[#5EC4FF] px-6 font-semibold text-[#05213F] transition hover:-translate-y-0.5 hover:bg-[#7ED0FF]">
                  {text.cta.primary}
                </Link>
                <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/50 px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white/10">
                  {text.cta.secondary}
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
