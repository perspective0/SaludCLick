'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    saludclickInstallPrompt?: Event;
  }
}

export default function PWARegistration() {
  useEffect(() => {
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      window.saludclickInstallPrompt = event;
      window.dispatchEvent(new Event('saludclick:install-available'));
    };

    window.addEventListener('beforeinstallprompt', captureInstallPrompt);

    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;

    // En desarrollo, el service worker cachea assets y rompe el HMR
    // (WebSocket a /_next/hmr devuelve ERR_INVALID_HTTP_RESPONSE).
    // Desregistramos cualquier SW previo y no registramos uno nuevo.
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => registration.unregister());
      }).catch(() => {});
      return;
    }

    const registerServiceWorker = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // La aplicación sigue funcionando normalmente si el navegador
        // no permite registrar el service worker.
      });
    };

    if (document.readyState === 'complete') {
      registerServiceWorker();
    } else {
      window.addEventListener('load', registerServiceWorker, { once: true });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('load', registerServiceWorker);
    };
  }, []);

  return null;
}
