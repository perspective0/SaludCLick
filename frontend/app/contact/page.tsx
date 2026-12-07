'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, HelpCircle, Mail, MapPin, MessageSquare } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { useI18n } from '@/i18n';
import { maskPhone } from '@/utils/inputMasks';

const SUPPORT_EMAIL = 'francisco.leocadio@saludclick.com.do';

const inputClass =
  'h-11 w-full rounded-xl border border-[#DBE7F4] bg-white px-3 text-sm text-[#0A2138] outline-none transition focus:border-[#004AAC] focus:ring-2 focus:ring-[#5EC4FF]/40 dark:border-[#16385A] dark:bg-[#03101D] dark:text-white dark:focus:border-[#5EC4FF]';

const labelClass = 'mb-1 block text-sm font-semibold text-[#0A2138] dark:text-[#EAF4FF]';

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const { locale, ready } = useI18n();
  const en = locale === 'en';

  if (!ready) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent(String(data.get('subject') || 'Contacto SaludClick'));
    const body = encodeURIComponent(
      [
        `${en ? 'Name' : 'Nombre'}: ${data.get('name') || ''}`,
        `${en ? 'Email' : 'Correo'}: ${data.get('email') || ''}`,
        `${en ? 'Phone' : 'Telefono'}: ${data.get('phone') || ''}`,
        `${en ? 'Type' : 'Tipo'}: ${data.get('type') || ''}`,
        '',
        String(data.get('message') || ''),
      ].join('\n')
    );

    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
  };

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
              <MessageSquare className="h-3.5 w-3.5" />
              {en ? 'Get in touch' : 'Contacto'}
            </p>
            <h1 className="mt-5 max-w-[22ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.1] tracking-tight text-[#0A2138] dark:text-white">
              {en ? 'Let’s talk about SaludClick' : 'Hablemos de SaludClick'}
            </h1>
            <p className="mt-5 max-w-[60ch] text-[17px] leading-8 text-[#5B6F86] dark:text-[#A4B8CD]">
              {en
                ? 'For support, medical requests, health centers or partnerships, you can reach us through our main channels.'
                : 'Para soporte, solicitudes médicas, centros de salud o colaboraciones, puedes escribirnos por los canales principales.'}
            </p>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1000px] px-6">
            <div className="grid gap-4 md:grid-cols-3">
              <ContactCard
                icon={Mail}
                title={en ? 'Email' : 'Correo'}
                text={SUPPORT_EMAIL}
                href={`mailto:${SUPPORT_EMAIL}`}
              />
              <ContactCard
                icon={MapPin}
                title={en ? 'Location' : 'Ubicación'}
                text={en ? 'Dominican Republic' : 'República Dominicana'}
                href="#"
              />
              <ContactCard
                icon={HelpCircle}
                title={en ? 'Help center' : 'Centro de ayuda'}
                text={en ? 'Guides and quick answers before writing to us.' : 'Guías y respuestas rápidas antes de escribirnos.'}
                href="/ayuda"
              />
            </div>

            <div className="mt-8 rounded-[20px] border border-[#DBE7F4] bg-white p-6 shadow-[0_16px_40px_rgba(0,74,172,0.08)] md:p-8 dark:border-[#16385A] dark:bg-[#0A2138]">
              <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] dark:text-white">
                {en ? 'Send a message' : 'Enviar mensaje'}
              </h2>
              <p className="mt-2 text-[14.5px] text-[#5B6F86] dark:text-[#A4B8CD]">
                {en
                  ? 'Complete the form and your email app will open with the message ready to send.'
                  : 'Completa el formulario y se abrirá tu correo con el mensaje listo para enviar.'}
              </p>
              <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={en ? 'Full name' : 'Nombre completo'} name="name" placeholder={en ? 'Your name' : 'Tu nombre'} required />
                  <Field label={en ? 'Email address' : 'Correo electrónico'} name="email" placeholder="correo@ejemplo.com" type="email" required />
                  <Field
                    label={en ? 'Phone' : 'Teléfono'}
                    name="phone"
                    placeholder="+1 829-555-1234"
                    mask={maskPhone}
                  />
                  <label>
                    <span className={labelClass}>{en ? 'Request type' : 'Tipo de consulta'}</span>
                    <select name="type" className={inputClass} defaultValue={en ? 'Support' : 'Soporte'}>
                      <option>{en ? 'Support' : 'Soporte'}</option>
                      <option>{en ? 'Medical request' : 'Solicitud médica'}</option>
                      <option>{en ? 'Health center' : 'Centro de salud'}</option>
                      <option>{en ? 'Partnership or collaboration' : 'Alianza o colaboración'}</option>
                      <option>{en ? 'Other' : 'Otro'}</option>
                    </select>
                  </label>
                </div>
                <Field label={en ? 'Subject' : 'Asunto'} name="subject" placeholder={en ? 'Message subject' : 'Motivo del mensaje'} required />
                <label>
                  <span className={labelClass}>{en ? 'Message' : 'Mensaje'}</span>
                  <textarea
                    name="message"
                    rows={6}
                    required
                    placeholder={en ? 'Briefly describe what you need...' : 'Describe brevemente lo que necesitas...'}
                    className="w-full rounded-xl border border-[#DBE7F4] bg-white px-3 py-3 text-sm text-[#0A2138] outline-none transition focus:border-[#004AAC] focus:ring-2 focus:ring-[#5EC4FF]/40 dark:border-[#16385A] dark:bg-[#03101D] dark:text-white dark:focus:border-[#5EC4FF]"
                  />
                </label>
                {sent && (
                  <p className="rounded-xl bg-[#E8F2FF] px-4 py-3 text-sm font-semibold text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
                    {en
                      ? 'Your email client opened with the message prepared.'
                      : 'Se abrió tu cliente de correo con el mensaje preparado.'}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-[#004AAC] px-5 text-sm font-bold text-white transition hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF] md:w-fit"
                >
                  {en ? 'Send message' : 'Enviar mensaje'}
                </button>
              </form>
            </div>

            <div className="mt-6 flex flex-wrap gap-6">
              <Link href="/para-medicos" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {en ? 'For doctors' : 'Para médicos'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/faq" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#004AAC] transition hover:gap-2.5 dark:text-[#5EC4FF]">
                {en ? 'Frequently asked questions' : 'Preguntas frecuentes'}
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

function Field({
  label,
  name,
  placeholder,
  type = 'text',
  required = false,
  mask,
}: {
  label: string;
  name: string;
  placeholder: string;
  type?: string;
  required?: boolean;
  mask?: (value: string) => string;
}) {
  return (
    <label>
      <span className={labelClass}>{label}</span>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        required={required}
        onChange={mask ? (event) => { event.currentTarget.value = mask(event.currentTarget.value); } : undefined}
        className={inputClass}
      />
    </label>
  );
}

function ContactCard({ icon: Icon, title, text, href }: { icon: any; title: string; text: string; href: string }) {
  return (
    <a
      href={href}
      className="rounded-[18px] border border-[#DBE7F4] bg-white p-5 transition hover:border-[#004AAC] dark:border-[#16385A] dark:bg-[#0A2138] dark:hover:border-[#5EC4FF]"
    >
      <span className="mb-4 grid h-10 w-10 place-items-center rounded-[12px] bg-[#E8F2FF] text-[#004AAC] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h2 className="font-bold text-[#0A2138] dark:text-white">{title}</h2>
      <p className="mt-1.5 break-words text-[14px] text-[#5B6F86] dark:text-[#A4B8CD]">{text}</p>
    </a>
  );
}
