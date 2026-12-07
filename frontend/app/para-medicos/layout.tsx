import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Para médicos',
  description:
    'Publica tu perfil verificado en SaludClick, define centros y horarios, y recibe reservas. Conoce el proceso de alta, los requisitos y las herramientas del portal médico.',
  path: '/para-medicos',
});

export default function ParaMedicosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
