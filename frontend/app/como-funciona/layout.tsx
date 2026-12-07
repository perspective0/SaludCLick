import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Cómo funciona',
  description:
    'Busca al especialista, elige un horario disponible y confirma tu cita en SaludClick. Conoce el proceso completo y qué necesitas antes de reservar.',
  path: '/como-funciona',
});

export default function ComoFuncionaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
