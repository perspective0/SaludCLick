'use client';

import Link from 'next/link';
import { ArrowRight, Code2, Database, HeartHandshake, Layers, Shield, Smartphone, UserRound } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';

export default function DeveloperPage() {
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
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(55rem_30rem_at_88%_0%,rgba(94,196,255,0.22),transparent_62%)]"
          />
          <div className="relative mx-auto w-full max-w-[1000px] px-6 py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
              <Code2 className="h-3.5 w-3.5" />
              {en ? 'Developer' : 'Desarrollador'}
            </p>
            <h1 className="mt-5 text-[clamp(2.2rem,4.5vw,3.4rem)] font-semibold leading-[1.05] tracking-tight text-[#0A2138] dark:text-white">
              Francisco Leocadio
            </h1>
            <p className="mt-3 inline-flex rounded-xl bg-[#05213F] px-4 py-2 text-sm font-semibold text-[#5EC4FF]">
              {en ? 'Systems Engineer' : 'Ingeniero en Sistemas'}
            </p>
            <p className="mt-5 max-w-[64ch] text-[17px] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
              {en
                ? 'SaludClick is a project designed, built and maintained to solve real healthcare management challenges: requests, verification, scheduling, centers, prescriptions, notifications and patient experience.'
                : 'SaludClick es un proyecto pensado, construido y mantenido con foco en resolver problemas reales de gestión médica: solicitudes, validaciones, agenda, centros, recetas, notificaciones y experiencia para pacientes.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link
                href="/doctors"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#004AAC] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
              >
                {en ? 'Explore SaludClick' : 'Explorar SaludClick'}
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#DBE7F4] px-5 text-sm font-semibold text-[#0A2138] transition hover:-translate-y-0.5 hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
              >
                {en ? 'Get in touch' : 'Contactar'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1000px] px-6">
            <article className="rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.08)] md:p-8 dark:border-[#16385A] dark:bg-[#0A2138]">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-[14px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <UserRound className="h-6 w-6" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] dark:text-white">
                {en ? 'About me' : 'Sobre mí'}
              </h2>
              <p className="mt-3 max-w-[70ch] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
                {en
                  ? 'I am Francisco Leocadio, systems engineer and SaludClick developer. My focus is building useful, clear and maintainable solutions for real processes, especially where technology can save time and reduce friction.'
                  : 'Soy Francisco Leocadio, ingeniero en sistemas y desarrollador de SaludClick. Mi enfoque es construir soluciones útiles, claras y mantenibles para procesos reales, especialmente donde la tecnología puede ahorrar tiempo y reducir fricción.'}
              </p>
            </article>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Tech
                icon={Code2}
                title={en ? 'Custom product' : 'Producto a medida'}
                text={en ? 'Workflows tailored to SaludClick, not a generic template.' : 'Flujos adaptados a SaludClick, no una plantilla generica.'}
              />
              <Tech
                icon={Database}
                title={en ? 'Organized data' : 'Datos organizados'}
                text={
                  en
                    ? 'Patients, doctors, appointments, centers and documents under a clear structure.'
                    : 'Pacientes, médicos, citas, centros y documentos bajo una estructura clara.'
                }
              />
              <Tech
                icon={Smartphone}
                title={en ? 'Practical experience' : 'Experiencia practica'}
                text={en ? 'Screens designed for daily use on web and mobile.' : 'Pantallas pensadas para uso diario en web y movil.'}
              />
              <Tech
                icon={Shield}
                title={en ? 'Access protection' : 'Cuidado de acceso'}
                text={
                  en
                    ? 'Roles, verification and permissions to protect sensitive information.'
                    : 'Roles, validaciones y permisos para proteger información sensible.'
                }
              />
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Tech
                icon={Layers}
                title={en ? 'What SaludClick builds' : 'Lo que construye SaludClick'}
                text={
                  en
                    ? 'Medical records, document verification, multiple centers, availability by location, bookings, prescriptions and history.'
                    : 'Registro médico, validación de documentos, centros múltiples, disponibilidad por sede, reservas, recetas e historial.'
                }
              />
              <Tech
                icon={HeartHandshake}
                title={en ? 'What is coming' : 'Lo que viene'}
                text={
                  en
                    ? 'WhatsApp reminders, approval improvements, administrative reports and more tools for daily operations.'
                    : 'Recordatorios por WhatsApp, mejoras de aprobacion, reportes administrativos y mas herramientas para operacion diaria.'
                }
              />
            </div>

            <article className="mt-6 rounded-[20px] border border-[#DBE7F4] bg-white p-6 md:p-8 dark:border-[#16385A] dark:bg-[#0A2138]">
              <span className="mb-4 grid h-11 w-11 place-items-center rounded-[13px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] dark:text-white">
                {en ? 'Developer note' : 'Nota del desarrollador'}
              </h2>
              <p className="mt-3 max-w-[70ch] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
                {en
                  ? 'This space can grow with professional links, a portfolio, social networks, a public roadmap, system version and direct contact options for partnerships or support.'
                  : 'Este espacio puede crecer con enlaces profesionales, portafolio, redes, hoja de ruta pública, versión del sistema y formas de contacto directo para colaboraciones o soporte.'}
              </p>
            </article>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function Tech({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <article className="rounded-[18px] border border-[#DBE7F4] bg-white p-5 transition hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]">
      <span className="mb-4 grid h-10 w-10 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h2 className="font-bold text-[#0A2138] dark:text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[#5B6F86] dark:text-[#A4B8CD]">{text}</p>
    </article>
  );
}
