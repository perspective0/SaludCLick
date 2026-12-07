/** Mapa único rol → panel de inicio. */
export const ROLE_HOME: Record<string, string> = {
  doctor: '/doctor/dashboard',
  admin: '/admin/dashboard',
  secretary: '/secretary/dashboard',
  patient: '/patient/dashboard',
};

/** Ruta por defecto de un rol; los roles desconocidos caen en el panel de paciente. */
export function dashboardForRole(role?: string | null) {
  return (role && ROLE_HOME[role]) || ROLE_HOME.patient;
}

const PRIVATE_SECTIONS = ['/doctor', '/admin', '/secretary', '/patient'];

/**
 * Un `redirect` solo es válido si es una ruta interna y no pertenece a la
 * sección privada de otro rol. Así un paciente no puede aterrizar en /admin.
 */
export function safeRedirectForRole(path: string | null, role?: string | null) {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null;
  if (!role) return path;
  const allowedSection = dashboardForRole(role).split('/')[1];
  const foreignSection = PRIVATE_SECTIONS.find(
    (section) => (path === section || path.startsWith(`${section}/`)) && section !== `/${allowedSection}`,
  );
  return foreignSection ? null : path;
}
