import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Ayuda',
  description:
    'Respuestas para pacientes y médicos y canales de soporte de SaludClick: preguntas frecuentes, guía de uso y contacto con el equipo.',
  path: '/ayuda',
});

export default function AyudaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
