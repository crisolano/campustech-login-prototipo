import { request } from './api.js';
import { saveSession, getSession } from './session.js';
import { startAgenda } from './login-agenda.js';

if (getSession()?.token) location.replace('app.html');

const form = document.getElementById('login-form');
const error = document.getElementById('login-error');
const button = form.querySelector('button[type="submit"]');
const label = button.firstElementChild;
const inputs = [form.elements.email, form.elements.password];
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Único punto que cambia el estado visual: el CSS lee data-state (idle | loading | error).
function setState(state, message = '') {
  form.dataset.state = state;
  error.textContent = message;
  button.disabled = state === 'loading';
  label.textContent = state === 'loading' ? 'Entrando…' : 'Entrar';
  for (const input of inputs) {
    if (state === 'error') {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }
}

form.addEventListener('input', () => {
  if (form.dataset.state === 'error') setState('idle');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (form.dataset.state === 'loading') return;
  const { email, password } = Object.fromEntries(new FormData(form));
  setState('loading');

  try {
    const data = await request('POST', '/api/auth/login', { email: email.trim(), password }, { auth: false });
    if (!data?.token) throw new Error('El servidor respondió sin token. Revisa el endpoint de inicio de sesión.');
    saveSession({ token: data.token, type: data.type ?? 'Bearer', email: data.email, name: data.name, role: data.role });
    if (!reducedMotion()) {
      document.body.classList.add('is-leaving');
      await new Promise((resolve) => setTimeout(resolve, 240));
    }
    location.replace('app.html');
  } catch (err) {
    setState('error', err.message);
    if (!reducedMotion()) {
      error.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      // Un solo vaivén de 4 px: avisa del fallo sin sacudir la pantalla.
      form.animate([{ transform: 'none' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }],
        { duration: 220, easing: 'ease-in-out' });
    }
    // El botón deshabilitado pierde el foco: se devuelve al campo que más se corrige.
    form.elements.password.focus();
  }
});

startAgenda(document.getElementById('agenda'));
