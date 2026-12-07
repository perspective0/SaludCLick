'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'saludclick_theme';

type Theme = 'light' | 'dark';

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
}

function getStoredTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

export default function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    try {
      const saved = getStoredTheme();
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ?? false;
      const initialTheme = saved || (prefersDark ? 'dark' : 'light');

      setTheme(initialTheme);
      applyTheme(initialTheme);
    } catch {
      const fallbackTheme: Theme = 'light';
      setTheme(fallbackTheme);
      applyTheme(fallbackTheme);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Algunos navegadores móviles bloquean el almacenamiento local.
    }
    applyTheme(nextTheme);
  };

  const isDark = theme === 'dark';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={
        inline
          ? 'notranslate inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DBE7F4] bg-white text-[#5B6F86] transition hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:bg-[#0A2138] dark:text-[#A4B8CD] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]'
          : 'notranslate fixed bottom-20 right-4 z-[60] inline-flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
      }
      aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
      translate="no"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
