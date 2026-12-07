'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI } from '@/utils/api';
import { dashboardForRole } from '@/utils/roles';

// Si la API no contesta (servidor caído o proxy colgado) no podemos dejar la
// pantalla en «Cargando...» indefinidamente: a los 8s resolvemos con la sesión
// guardada en el navegador y, si no hay, mandamos a login.
const SESSION_TIMEOUT_MS = 8000;

export default function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: string | string[];
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const isAllowed = (role?: string) => {
      if (!requiredRole) return true;
      return Array.isArray(requiredRole) ? requiredRole.includes(String(role)) : role === requiredRole;
    };

    const goToLogin = () => {
      const redirect = `${window.location.pathname}${window.location.search}`;
      router.push(`/login?redirect=${encodeURIComponent(redirect)}`);
    };

    // Respaldo cuando `GET /auth/me` no responde: usamos el usuario guardado en
    // localStorage. Si el rol no coincide, lo llevamos a su propio panel.
    const authorizeFromCache = () => {
      try {
        const stored = localStorage.getItem('user');
        const cached = stored ? JSON.parse(stored) : null;
        if (!cached) {
          goToLogin();
          return;
        }
        if (!isAllowed(cached.role)) {
          router.replace(dashboardForRole(cached.role));
          return;
        }
        if (active) setIsAuthorized(true);
      } catch {
        goToLogin();
      }
    };

    async function verifySession() {
      const timeout = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('session-timeout')), SESSION_TIMEOUT_MS);
      });

      try {
        const response = await Promise.race([authAPI.me(), timeout]);
        const userData = response?.data;

        if (!userData) {
          goToLogin();
          return;
        }

        localStorage.setItem('user', JSON.stringify({
          id: userData.id,
          email: userData.email,
          firstName: userData.first_name || userData.firstName,
          lastName: userData.last_name || userData.lastName,
          role: userData.role,
          avatar: userData.avatar,
          isVerified: userData.doctor_verified !== false,
        }));

        const role = userData.role;
        const canCompletePendingProfile = window.location.pathname.startsWith('/doctor/profile');
        if (role === 'doctor' && userData.doctor_verified === false && !canCompletePendingProfile && !window.location.pathname.startsWith('/doctor/pending-approval')) {
          router.replace('/doctor/pending-approval');
          return;
        }
        if (!isAllowed(role)) {
          router.replace(dashboardForRole(role));
          return;
        }

        if (active) setIsAuthorized(true);
      } catch (error: any) {
        if (error?.message === 'session-timeout') {
          authorizeFromCache();
          return;
        }
        localStorage.removeItem('user');
        goToLogin();
      } finally {
        if (active) setIsLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [requiredRole, router]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
