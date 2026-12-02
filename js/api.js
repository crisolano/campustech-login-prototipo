import { API_BASE_URL } from './config.js';
import { getSession, clearSession } from './session.js';

const DEFAULT_MESSAGES = {
  400: 'Los datos enviados no son válidos.',
  401: 'No autorizado. Revisa tus credenciales o vuelve a iniciar sesión.',
  403: 'Tu cuenta no tiene permiso para realizar esta acción.',
  404: 'No se encontró el recurso solicitado.',
  409: 'La operación entra en conflicto con el estado actual.',
  500: 'Error interno del servidor. Inténtalo más tarde.',
};

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Único punto de acceso a la API. Error estándar del backend: { timestamp, status, error, message, path }.
export async function request(method, path, body, { auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getSession()?.token;
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch solo falla así por red o CORS, nunca por credenciales.
    throw new ApiError(0, 'No se pudo conectar con el servidor. Comprueba que la API esté activa y permita este origen (CORS).');
  }

  const data = await response.json().catch(() => null);
  if (response.ok) return data;

  if (response.status === 401 && auth) {
    clearSession();
    location.replace('index.html');
  }
  throw new ApiError(
    response.status,
    data?.message || DEFAULT_MESSAGES[response.status] || `Error ${response.status}`,
    data,
  );
}

// supuesto: cada inscripción trae workshopId o un objeto workshop con id; confirmar con el DTO del backend.
export const enrollmentWorkshopId = (enrollment) => enrollment.workshopId ?? enrollment.workshop?.id;
