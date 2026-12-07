import type { Metadata, Viewport } from 'next';
import GlobalToggles from '@/components/GlobalToggles';
import PageTransition from '@/components/PageTransition';
import InstallAppNotice from '@/components/InstallAppNotice';
import PWARegistration from '@/components/PWARegistration';
import RuntimeSettings from '@/components/RuntimeSettings';
import CookieConsent from '@/components/CookieConsent';
import { ToastProvider } from '@/components/Toast';
import { I18nProvider } from '@/i18n';
import {
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
} from '@/lib/seo';
import './globals.css';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: SITE_NAME,
  manifest: '/manifest.webmanifest',
  title: {
    default: SITE_TITLE,
    template: '%s | SaludClick',
  },
  description: SITE_DESCRIPTION,
  other: {
    'mobile-web-app-capable': 'yes',
  },
  keywords: [
    'SaludClick',
    'citas médicas',
    'médicos',
    'telemedicina',
    'teleconsulta',
    'salud digital',
    'agenda médica',
  ],
  authors: [{ name: 'SaludClick', url: siteUrl }],
  creator: 'SaludClick',
  publisher: 'SaludClick',
  category: 'health',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    url: '/',
    locale: 'es_DO',
    siteName: 'SaludClick',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'SaludClick, tu salud a un clic de distancia',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image'],
  },
  icons: {
    icon: [{ url: '/icono.png', type: 'image/png' }],
    shortcut: ['/icono.png'],
    apple: [
      {
        url: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SaludClick',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  alternates: {
    canonical: '/',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: {
      'msvalidate.01': 'CD69EF50D8126383D3096AB83EFE93FD',
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var savedTheme = null;
                try {
                  savedTheme = localStorage.getItem('saludclick_theme');
                } catch (_) {}
                var prefersDark = false;
                try {
                  prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                } catch (_) {}
                var theme = (savedTheme === 'dark' || savedTheme === 'light') ? savedTheme : (prefersDark ? 'dark' : 'light');
                document.documentElement.classList.toggle('dark', theme === 'dark');
                document.documentElement.style.colorScheme = theme;
              } catch (_) {}
              // En desarrollo, 127.0.0.1 rompe el WebSocket de HMR; redirigir a localhost.
              try {
                if (window.location.hostname === '127.0.0.1') {
                  window.location.replace(window.location.href.replace('127.0.0.1', 'localhost'));
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="bg-light text-dark">
        <PWARegistration />
        <RuntimeSettings />
        <I18nProvider>
          <ToastProvider>
            <InstallAppNotice />
            <PageTransition>{children}</PageTransition>
            <GlobalToggles />
            <CookieConsent />
          </ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
