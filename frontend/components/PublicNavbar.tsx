'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import ThemeToggle from '@/components/ThemeToggle';
import { useI18n } from '@/i18n';

export default function PublicNavbar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = [
    { href: '/', label: t('home') },
    { href: '/doctors', label: t('searchDoctors') },
    { href: '/como-funciona', label: t('howItWorks') },
    { href: '/para-medicos', label: t('forDoctors') },
    { href: '/ayuda', label: t('helpCenter') },
  ];

  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-[#DBE7F4] bg-white/95 backdrop-blur-xl dark:border-[#16385A] dark:bg-[#0A2138]/95">
      <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center gap-7 px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="SaludClick, inicio">
          <Image src="/icono.png" alt="SaludClick" width={36} height={36} className="h-9 w-9 brand-heart" priority />
          <span className="text-[19px] font-bold tracking-tight text-[#004AAC] dark:text-[#5EC4FF]">
            Salud<span className="text-[#0A2138] dark:text-white">Click</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#5B6F86] dark:text-[#A4B8CD] lg:flex" aria-label="Navegación principal">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`py-2 hover:text-[#0A2138] dark:hover:text-white ${
                isActive(item.href) ? 'font-semibold text-[#004AAC] dark:text-[#5EC4FF]' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          <div className="hidden lg:flex lg:items-center lg:gap-2.5">
            <LanguageToggle />
            <ThemeToggle inline />
          </div>
          <Link
            href="/login"
            className="hidden h-10 items-center rounded-xl border border-[#DBE7F4] px-4 text-sm font-semibold text-[#0A2138] transition hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF] sm:inline-flex"
          >
            {t('login')}
          </Link>
          <Link
            href="/register"
            className="inline-flex h-10 items-center rounded-xl bg-[#004AAC] px-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
          >
            {t('register')}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#DBE7F4] text-[#5B6F86] dark:border-[#16385A] dark:text-[#A4B8CD] lg:hidden"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="public-mobile-menu" className="border-t border-[#DBE7F4] bg-white px-6 pb-6 dark:border-[#16385A] dark:bg-[#0A2138] lg:hidden">
          <nav className="grid" aria-label="Navegación móvil">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-[#DBE7F4] py-3 font-semibold dark:border-[#16385A]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/login" className="inline-flex h-10 items-center rounded-xl border border-[#DBE7F4] px-4 text-sm font-semibold dark:border-[#16385A]">
              {t('login')}
            </Link>
            <Link href="/register" className="inline-flex h-10 items-center rounded-xl bg-[#5EC4FF] px-4 text-sm font-semibold text-[#05213F]">
              {t('register')}
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-2.5">
            <LanguageToggle />
            <ThemeToggle inline />
          </div>
        </div>
      )}
    </header>
  );
}
