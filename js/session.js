// Sesión en localStorage, como exige el documento de requisitos: { token, type, email, name, role }.
// Contrato con la pantalla de login (otra rama): guardar con saveSession() y redirigir a app.html.
const KEY = 'campustech.session';

export function saveSession(session) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

// Acepta ADMIN y ROLE_ADMIN. Solo decide qué se muestra; Spring Security es quien autoriza.
export const normalizeRole = (role) => String(role ?? '').replace(/^ROLE_/, '').toUpperCase();

export const isAdmin = (session) => normalizeRole(session?.role) === 'ADMIN';
