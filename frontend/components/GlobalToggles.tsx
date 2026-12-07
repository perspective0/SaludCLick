'use client';

import { usePathname } from 'next/navigation';
import LanguageToggle from '@/components/LanguageToggle';
import ThemeToggle from '@/components/ThemeToggle';

// Estas páginas ya muestran los toggles de idioma y tema dentro del navbar público.
const PUBLIC_ROUTES = ['/', '/doctors', '/como-funciona', '/para-medicos', '/ayuda', '/about', '/faq', '/contact', '/terms', '/privacy', '/developer'];

// Rutas inmersivas: los controles flotantes tapaban la barra de la videollamada.
const IMMERSIVE_ROUTES = ['/teleconsulta'];

export default function GlobalToggles() {
  const pathname = usePathname();

  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isImmersiveRoute = IMMERSIVE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  if (isPublicRoute || isImmersiveRoute) return null;

  return (
    <>
      <ThemeToggle />
      <LanguageToggle floating />
    </>
  );
}
