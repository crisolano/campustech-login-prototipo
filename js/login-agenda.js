// Agenda semanal decorativa del login. Días, fechas y línea de "ahora" son reales;
// los bloques son un patrón fijo, no datos del servidor.

const START = 8;
const END = 18;
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

// d: día (0 = lunes), s: hora de inicio, h: duración en horas. Sin label = mentoría (bloque de contorno).
const BLOCKS = [
  { d: 0, s: 9, h: 3, label: 'Spring Boot' },
  { d: 0, s: 15, h: 1 },
  { d: 1, s: 10, h: 4, label: 'Bases de Datos' },
  { d: 1, s: 16, h: 1.5 },
  { d: 2, s: 8, h: 1 },
  { d: 2, s: 10, h: 3, label: 'Frontend' },
  { d: 2, s: 14, h: 3, label: 'Spring Boot' },
  { d: 3, s: 9, h: 3, label: 'Frontend' },
  { d: 3, s: 13, h: 1 },
  { d: 3, s: 14, h: 4, label: 'Bases de Datos' },
  { d: 4, s: 9, h: 1 },
  { d: 4, s: 11, h: 3, label: 'Spring Boot' },
  { d: 4, s: 15, h: 1 },
];

/**
 * Lógica de fechas, pura. Devuelve los cinco días (lunes a viernes) de la semana de `now`,
 * el índice de hoy (-1 en fin de semana) y la posición 0–1 de la línea de "ahora"
 * (null si es fin de semana o la hora queda fuera de la franja visible).
 */
export function weekState(now, startHour = START, endHour = END) {
  const weekday = now.getDay(); // 0 = domingo
  const days = Array.from({ length: 5 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((weekday + 6) % 7) + i));
  const todayIndex = weekday >= 1 && weekday <= 5 ? weekday - 1 : -1;
  const hour = now.getHours() + now.getMinutes() / 60;
  const nowPos = todayIndex >= 0 && hour >= startHour && hour < endHour
    ? (hour - startHour) / (endHour - startHour)
    : null;
  return { days, todayIndex, nowPos };
}

// 9.5 → "09:30"
const hhmm = (hour) => `${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function startAgenda(root) {
  const weekdayFmt = new Intl.DateTimeFormat('es', { weekday: 'short' });
  const dayFmt = new Intl.DateTimeFormat('es', { day: 'numeric' });
  const timeFmt = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit', hour12: false });
  const span = END - START;
  let days = [];
  let nowLine;
  let nowTime;
  let monday = 0;

  // La posición viaja en --now / --today: el CSS decide el eje (vertical en escritorio, horizontal en móvil).
  function mark(state, now) {
    days.forEach((node, i) => node.classList.toggle('is-today', i === state.todayIndex));
    nowLine.hidden = state.nowPos == null;
    if (state.nowPos == null) return;
    nowLine.style.setProperty('--today', state.todayIndex);
    nowLine.style.setProperty('--now', state.nowPos.toFixed(4));
    nowTime.textContent = timeFmt.format(now);
  }

  function build(animate) {
    const now = new Date();
    const state = weekState(now);
    monday = +state.days[0];

    const grid = el('div', 'agenda-grid');
    for (let i = 0; i <= span; i++) {
      const rule = el('div', 'agenda-rule');
      rule.style.setProperty('--p', i / span);
      if (i % 2 === 0) rule.append(el('span', '', hhmm(START + i))); // cada dos horas, para que respire
      grid.append(rule);
    }
    nowLine = el('div', 'agenda-now');
    nowTime = el('span', 'agenda-now-time');
    nowLine.append(el('i', 'agenda-now-line'), el('i', 'agenda-now-today'), nowTime);
    grid.append(nowLine);

    const week = el('div', 'agenda-days');
    const tracks = [];
    days = state.days.map((date) => {
      const day = el('div', 'agenda-day');
      const head = el('div', 'agenda-date');
      head.append(el('span', 'agenda-weekday', weekdayFmt.format(date).replace('.', '')), el('span', 'agenda-daynum', dayFmt.format(date)));
      const track = el('div', 'agenda-track');
      tracks.push(track);
      day.append(head, track);
      return day;
    });
    week.append(...days);

    // Se encienden por hora de inicio, no por columna: se lee como una semana que se va llenando.
    [...BLOCKS].sort((a, b) => a.s - b.s || a.d - b.d).forEach((block, i) => {
      const node = el('div', block.label ? 'agenda-block' : 'agenda-block agenda-block--mentoring');
      node.append(el('span', 'agenda-block-name', block.label ?? 'Mentoría'));
      if (block.h >= 1.5) node.append(el('span', 'agenda-block-time', `${hhmm(block.s)} – ${hhmm(block.s + block.h)}`));
      node.style.setProperty('--s', (block.s - START) / span);
      node.style.setProperty('--h', block.h / span);
      tracks[block.d].append(node);
      // 13 bloques: 120 + 12 × 55 + 240 ms ≈ 1 s en total.
      if (animate) {
        node.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }],
          { duration: 240, delay: 120 + i * 55, easing: EASE, fill: 'backwards' });
      }
    });

    const legend = el('div', 'agenda-legend');
    legend.append(
      el('span', 'agenda-key', 'Taller'),
      el('span', 'agenda-key agenda-key--mentoring', 'Mentoría'),
      el('span', 'agenda-key agenda-key--now', 'Ahora'),
      el('span', 'agenda-sample', 'Muestra ilustrativa'),
    );

    const body = el('div', 'agenda-body');
    body.append(week, grid);
    root.replaceChildren(el('p', 'agenda-title', 'Esta semana'), body, legend);

    if (animate && state.nowPos != null) {
      // Barrido de entrada: la línea parte de las 08:00 y se detiene en la hora real.
      mark({ ...state, nowPos: 0 }, now);
      nowLine.getBoundingClientRect(); // fija el punto de partida antes de la transición
      nowLine.classList.add('is-sweeping');
      nowLine.addEventListener('transitionend', () => nowLine.classList.remove('is-sweeping'), { once: true });
    }
    mark(state, now);
  }

  build(!matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Se reprograma al cambio de minuto; si cambia la semana, se reconstruye sin animación.
  const untilNextMinute = () => 60000 - (Date.now() % 60000) + 50;
  setTimeout(function tick() {
    const now = new Date();
    const state = weekState(now);
    if (+state.days[0] !== monday) build(false);
    else mark(state, now);
    setTimeout(tick, untilNextMinute());
  }, untilNextMinute());
}
