'use client';

import Link from 'next/link';
import { ArrowRight, CalendarCheck, HeartPulse, ShieldCheck, Users } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

export default function AboutPage() {
  const { locale, ready } = useI18n();
  const en = locale === 'en';

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_12%_8%,rgba(94,196,255,0.2),transparent_62%)]"
          />
          <div className="relative mx-auto w-full max-w-[1000px] px-6 py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
              <HeartPulse className="h-3.5 w-3.5" />
              {en ? 'About us' : 'Sobre nosotros'}
            </p>
            <h1 className="mt-5 max-w-[26ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.1] tracking-tight text-[#0A2138] dark:text-white">
              {en
                ? 'SaludClick was created to make digital healthcare simpler'
                : 'SaludClick nace para hacer más simple la atención médica digital'}
            </h1>
            <p className="mt-5 max-w-[64ch] text-[17px] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
              {en
                ? 'The platform helps patients find doctors, book appointments and keep important information organized. For professionals, it provides a clear way to manage profiles, centers, schedules, consultations and follow-up.'
                : 'La plataforma ayuda a pacientes a encontrar médicos, agendar citas y mantener información importante organizada. Para profesionales, ofrece una forma clara de administrar perfil, centros, horarios, consultas y seguimiento.'}
            </p>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1000px] px-6">
            <div className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.08)] md:p-8 dark:border-[#16385A] dark:bg-[#0A2138]">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-[14px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <HeartPulse className="h-6 w-6" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] dark:text-white">
                {en ? 'Our central idea' : 'Nuestra idea central'}
              </h2>
              <p className="mt-3 max-w-[70ch] leading-7 text-[#5B6F86] dark:text-[#A4B8CD]">
                {en
                  ? 'Reduce friction in healthcare processes: fewer missed calls, less scattered information and more clarity for patients, doctors and administrators.'
                  : 'Reducir fricción en los procesos de salud: menos llamadas perdidas, menos información dispersa y más claridad para pacientes, doctores y administradores.'}
              </p>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-3">
              <Value
                icon={CalendarCheck}
                title={en ? 'Clear scheduling' : 'Agenda clara'}
                text={
                  en
                    ? 'Appointments, schedules and centers are organized in an easy-to-review flow.'
                    : 'Citas, horarios y centros se organizan en un flujo fácil de revisar.'
                }
              />
              <Value
                icon={ShieldCheck}
                title={en ? 'Responsible verification' : 'Validación responsable'}
                text={
                  en
                    ? 'Doctors go through credential review before their account is activated.'
                    : 'Los médicos pasan por revisión de credenciales antes de activar su cuenta.'
                }
              />
              <Value
                icon={Users}
                title={en ? 'Real connection' : 'Conexión real'}
                text={
                  en
                    ? 'Patients, doctors, secretaries and administrators work with the same information.'
                    : 'Pacientes, médicos, secretarias y administración trabajan sobre la misma información.'
                }
              />
            </div>

            <div className="mt-10 flex flex-wrap gap-2.5">
              <Link
                href="/doctors"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#004AAC] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
              >
                {en ? 'Find doctors' : 'Buscar médicos'}
              </Link>
              <Link
                href="/para-medicos"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#DBE7F4] px-5 text-sm font-semibold text-[#0A2138] transition hover:-translate-y-0.5 hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
              >
                {en ? 'For doctors' : 'Para médicos'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function Value({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <article className="rounded-[18px] border border-[#DBE7F4] bg-white p-6 dark:border-[#16385A] dark:bg-[#0A2138]">
      <span className="mb-4 grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="text-lg font-bold text-[#0A2138] dark:text-white">{title}</h3>
      <p className="mt-2 text-[14.5px] leading-6 text-[#5B6F86] dark:text-[#A4B8CD]">{text}</p>
    </article>
  );
}
