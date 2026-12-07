'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { useI18n } from '@/i18n';

const copy = {
  es: {
    tagline: 'Atención médica organizada, cerca de ti.',
    patients: 'Pacientes',
    professionals: 'Profesionales',
    contact: 'Contacto',
    search: 'Buscar médicos',
    how: 'Cómo funciona',
    appointments: 'Mis citas',
    faq: 'Preguntas frecuentes',
    forDoctors: 'Para médicos',
    join: 'Únete como médico',
    login: 'Acceso profesional',
    help: 'Centro de ayuda',
    contactForm: 'Formulario de contacto',
    developer: 'Desarrollador',
    rights: 'Todos los derechos reservados.',
    privacy: 'Privacidad',
    terms: 'Términos de uso',
  },
  en: {
    tagline: 'Organized medical care, close to you.',
    patients: 'Patients',
    professionals: 'Professionals',
    contact: 'Get in touch',
    search: 'Find doctors',
    how: 'How it works',
    appointments: 'My appointments',
    faq: 'Frequently asked questions',
    forDoctors: 'For doctors',
    join: 'Join as a doctor',
    login: 'Professional access',
    help: 'Help center',
    contactForm: 'Contact form',
    developer: 'Developer',
    rights: 'All rights reserved.',
    privacy: 'Privacy',
    terms: 'Terms of use',
  },
};

export default function PublicFooter() {
  const { locale } = useI18n();
  const text = copy[locale === 'en' ? 'en' : 'es'];

  return (
    <footer className="bg-[#05213F] py-14 text-[#CBD5E1]">
      <div className="mx-auto w-full max-w-[1200px] px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="SaludClick, inicio">
              <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" />
              <span className="text-[19px] font-bold tracking-tight text-[#5EC4FF]">
                Salud<span className="text-white">Click</span>
              </span>
            </Link>
            <p className="mt-3.5 max-w-[30ch] text-sm text-[#94A3B8]">{text.tagline}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#5EC4FF]">{text.patients}</h3>
            <div className="mt-4 grid gap-2.5 text-sm">
              <Link href="/doctors" className="hover:text-white hover:underline hover:underline-offset-4">{text.search}</Link>
              <Link href="/como-funciona" className="hover:text-white hover:underline hover:underline-offset-4">{text.how}</Link>
              <Link href="/patient/appointments" className="hover:text-white hover:underline hover:underline-offset-4">{text.appointments}</Link>
              <Link href="/faq" className="hover:text-white hover:underline hover:underline-offset-4">{text.faq}</Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#5EC4FF]">{text.professionals}</h3>
            <div className="mt-4 grid gap-2.5 text-sm">
              <Link href="/para-medicos" className="hover:text-white hover:underline hover:underline-offset-4">{text.forDoctors}</Link>
              <Link href="/register?type=doctor" className="hover:text-white hover:underline hover:underline-offset-4">{text.join}</Link>
              <Link href="/login" className="hover:text-white hover:underline hover:underline-offset-4">{text.login}</Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#5EC4FF]">{text.contact}</h3>
            <div className="mt-4 grid gap-2.5 text-sm">
              <a href="mailto:francisco.leocadio@saludclick.com.do" className="inline-flex items-center gap-2 break-all hover:text-white">
                <Mail className="h-4 w-4 shrink-0" />
                francisco.leocadio@saludclick.com.do
              </a>
              <Link href="/ayuda" className="hover:text-white hover:underline hover:underline-offset-4">{text.help}</Link>
              <Link href="/contact" className="hover:text-white hover:underline hover:underline-offset-4">{text.contactForm}</Link>
              <Link href="/developer" className="hover:text-white hover:underline hover:underline-offset-4">{text.developer}</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#16395C] pt-5 text-xs text-[#7C8EA3]">
          <p>© {new Date().getFullYear()} SaludClick. {text.rights}</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">{text.privacy}</Link>
            <Link href="/terms" className="hover:text-white">{text.terms}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
