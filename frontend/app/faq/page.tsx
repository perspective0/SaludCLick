'use client';

import Link from 'next/link';
import { ArrowRight, ChevronDown, HelpCircle, ShieldCheck, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

const faqsEs = [
  {
    question: '¿Qué es SaludClick?',
    answer: 'SaludClick es una plataforma para conectar pacientes, médicos y centros de salud. Permite buscar profesionales, agendar citas, gestionar disponibilidad y mantener información médica organizada.',
  },
  {
    question: '¿Necesito una cuenta para buscar médicos?',
    answer: 'Puedes explorar médicos desde el listado público. Para agendar citas, ver tu historial, consultar recetas o recibir notificaciones necesitas una cuenta de paciente.',
  },
  {
    question: '¿Cómo se valida un médico?',
    answer: 'Las solicitudes médicas pasan por revisión administrativa. Se solicita exequátur, cédula, soporte de especialidad y documentos adicionales para confirmar la identidad y las credenciales.',
  },
  {
    question: '¿Puedo elegir el centro donde quiero ver al médico?',
    answer: 'Si el médico atiende en varios centros, al reservar puedes seleccionar el centro disponible para esa cita. La ciudad del centro aparece para ayudarte a elegir.',
  },
  {
    question: '¿SaludClick ofrece diagnósticos médicos?',
    answer: 'No. SaludClick facilita la conexión, la agenda y la gestión digital. El diagnóstico, el tratamiento y el seguimiento clínico corresponden al profesional de salud que atiende al paciente.',
  },
  {
    question: '¿Mis datos están protegidos?',
    answer: 'La plataforma organiza la información para que solo usuarios autorizados relacionados con tu atención puedan acceder a los datos necesarios.',
  },
];

export default function FAQPage() {
  const [open, setOpen] = useState(0);
  const { locale, ready } = useI18n();
  const en = locale === 'en';
  const faqs = en
    ? [
        { question: 'What is SaludClick?', answer: 'SaludClick is a platform that connects patients, doctors and health centers. It lets you search for professionals, book appointments, manage availability and keep medical information organized.' },
        { question: 'Do I need an account to search for doctors?', answer: 'You can explore doctors from the public directory. To book appointments, view your records, check prescriptions or receive notifications, you need a patient account.' },
        { question: 'How is a doctor verified?', answer: 'Medical applications go through administrative review. We request a professional license, national ID, specialty documentation and additional documents to confirm identity and credentials.' },
        { question: 'Can I choose the center where I want to see the doctor?', answer: 'If a doctor works at several centers, you can select the available center when booking. The center city is shown to help you choose.' },
        { question: 'Does SaludClick provide medical diagnoses?', answer: 'No. SaludClick facilitates connection, scheduling and digital management. Diagnosis, treatment and clinical follow-up belong to the healthcare professional treating the patient.' },
        { question: 'Is my data protected?', answer: 'The platform organizes information so that only authorized users involved in your care can access the data they need.' },
      ]
    : faqsEs;

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          }),
        }}
      />
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_12%_8%,rgba(94,196,255,0.2),transparent_62%)]"
          />
          <div className="relative mx-auto w-full max-w-[1000px] px-6 py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
              <HelpCircle className="h-3.5 w-3.5" />
              {en ? 'Frequently asked questions' : 'Preguntas frecuentes'}
            </p>
            <h1 className="mt-5 max-w-[24ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.1] tracking-tight text-[#0A2138] dark:text-white">
              {en ? 'Quick answers about SaludClick' : 'Respuestas rápidas sobre SaludClick'}
            </h1>
            <p className="mt-5 max-w-[58ch] text-[17px] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
              {en
                ? 'Everything patients, doctors and health centers need to know before using the platform.'
                : 'Lo esencial para pacientes, médicos y centros antes de usar la plataforma.'}
            </p>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1000px] px-6">
            <div className="divide-y divide-[#DBE7F4] overflow-hidden rounded-[18px] border border-[#DBE7F4] bg-white shadow-[0_16px_40px_rgba(0,74,172,0.08)] dark:divide-[#16385A] dark:border-[#16385A] dark:bg-[#0A2138]">
              {faqs.map((faq, index) => {
                const isOpen = open === index;
                return (
                  <div key={faq.question} className="p-5 md:p-6">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 text-left text-[16.5px] font-semibold text-[#0A2138] transition hover:text-[#004AAC] dark:text-white dark:hover:text-[#5EC4FF]"
                      aria-expanded={isOpen}
                    >
                      {faq.question}
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#004AAC] transition dark:text-[#5EC4FF] ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-4 max-w-[72ch] text-[15px] leading-7 text-[#5B6F86] dark:text-[#A4B8CD]">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-6">
              <Link href="/ayuda" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {en ? 'Go to the help center' : 'Ir al centro de ayuda'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {en ? 'Contact the team' : 'Contactar al equipo'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <InfoCard
                icon={Stethoscope}
                title={en ? 'For doctors' : 'Para médicos'}
                text={
                  en
                    ? 'Request access, verify your credentials and configure centers, schedules and your professional profile.'
                    : 'Solicita acceso, valida tus credenciales y configura centros, horarios y perfil profesional.'
                }
                href="/para-medicos"
                cta={en ? 'See how to join' : 'Ver cómo unirme'}
              />
              <InfoCard
                icon={ShieldCheck}
                title={en ? 'For patients' : 'Para pacientes'}
                text={
                  en
                    ? 'Book with verified professionals and stay up to date with your appointments and records.'
                    : 'Agenda con profesionales verificados y mantente al tanto de tus citas e historial.'
                }
                href="/como-funciona"
                cta={en ? 'How it works' : 'Cómo funciona'}
              />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  text,
  href,
  cta,
}: {
  icon: any;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <article className="flex flex-col rounded-[18px] border border-[#DBE7F4] bg-white p-6 dark:border-[#16385A] dark:bg-[#0A2138]">
      <span className="mb-3 grid h-10 w-10 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h2 className="font-bold text-[#0A2138] dark:text-white">{title}</h2>
      <p className="mt-2 text-[14.5px] leading-6 text-[#5B6F86] dark:text-[#A4B8CD]">{text}</p>
      <Link href={href} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
        {cta}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </article>
  );
}
