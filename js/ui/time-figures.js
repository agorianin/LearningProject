// Clocks and calendars: pictures for lessons, and a clock the player sets by moving its hands.
import { CALENDAR_YEAR, MONTHS, clockText, daysIn, digitalText, firstWeekday, parseClock, parseDate } from '../engine/time.js';
import { h, svg } from './dom.js';

const HALF_DAY = 12 * 60;
const STEP = 5; // minutes

const point = (degrees, r) => [Math.sin((degrees * Math.PI) / 180) * r, -Math.cos((degrees * Math.PI) / 180) * r];

/** A clock with hands. The short hour hand is orange and the long minute hand is blue, in every lesson.
    `ring` adds the minutes around it: 5, 10, 15... */
export function clockFace(minutes, { ring = false } = {}) {
  const half = ring ? 134 : 108;
  const label = (n, degrees, r, className) => {
    const [x, y] = point(degrees, r);
    return svg('text', { x, y, class: className, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(n));
  };
  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const tick = (_, i) => {
    const [[x1, y1], [x2, y2]] = [point(i * 6, i % 5 ? 92 : 87), point(i * 6, 97)];
    return svg('line', { x1, y1, x2, y2, class: i % 5 ? 'clock-tick' : 'clock-tick is-five' });
  };
  const hourHand = svg('path', { class: 'clock-hour', d: 'M-5 12V-36H-10L0 -51L10 -36H5V12Z' });
  const minuteHand = svg('path', { class: 'clock-minute', d: 'M-3 16V-76H-7L0 -91L7 -76H3V16Z' });
  const el = svg('svg', { class: 'clock', viewBox: `${-half} ${-half} ${half * 2} ${half * 2}`, role: 'img', 'aria-label': 'שעון עם מחוגים' },
    svg('circle', { r: 102, class: 'clock-dial' }),
    Array.from({ length: 60 }, tick),
    ring && hours.map((n) => label((n * 5) % 60, n * 30, 119, 'clock-ring')),
    hourHand, minuteHand, svg('circle', { r: 6, class: 'clock-pin' }),
    // last, so the number a hand points at stays readable
    hours.map((n) => label(n, n * 30, 68, 'clock-number')));
  const show = (t) => {
    hourHand.setAttribute('transform', `rotate(${(t % HALF_DAY) / 2})`);
    minuteHand.setAttribute('transform', `rotate(${(t % 60) * 6})`);
  };
  show(minutes);
  return { el, show };
}

// Digits of five rows and three columns, like the lights of a digital clock.
const LIGHTS = ['111101101101111', '001001001001001', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];

function digitalClock(minutes) {
  const parts = [];
  let x = 0;
  for (const ch of digitalText(minutes)) {
    const [rows, width] = ch === ':' ? ['01010', 1] : [LIGHTS[Number(ch)], 3];
    [...rows].forEach((on, i) => {
      if (on === '1') parts.push(svg('rect', { x: x + (i % width), y: Math.floor(i / width), width: 1.02, height: 1.02 }));
    });
    x += width + 1;
  }
  return h('div', { class: 'digital', dir: 'ltr' },
    svg('svg', { viewBox: `0 0 ${x - 1} 5`, role: 'img', 'aria-label': digitalText(minutes) }, parts));
}

export function clockFigure({ times, face = 'hands', ring, labels = [] }) {
  return h('div', { class: 'figure clocks' }, times.map((time, i) => {
    const minutes = parseClock(time);
    return h('div', { class: 'clock-item' },
      labels[i] && h('span', { class: 'clock-label' }, labels[i]),
      face !== 'digital' && clockFace(minutes, { ring }).el,
      face !== 'hands' && digitalClock(minutes));
  }));
}

/** One or two months of the calendar, as it hangs on a wall. Marked days can show an emoji. */
export function calendarFigure({ month, months = 1, marks = [] }) {
  const marked = new Map(marks.map(({ date, text }) => {
    const { day, month: m } = parseDate(date);
    return [`${day}.${m}`, text ?? ''];
  }));
  const page = (_, i) => {
    const m = Number(month) + i;
    const blanks = firstWeekday(m, CALENDAR_YEAR) - 1;
    const cells = [...Array(blanks).fill(null), ...Array.from({ length: daysIn(m) }, (_d, d) => d + 1)];
    while (cells.length % 7) cells.push(null);
    const cell = (day) => {
      const text = marked.get(`${day}.${m}`);
      return h('td', { class: text === undefined ? null : 'is-marked' }, day && h('span', {}, String(day)), text && h('span', { class: 'calendar-text' }, text));
    };
    return h('table', { class: 'calendar', dir: 'rtl' },
      h('caption', {}, `${MONTHS[m - 1]} ${CALENDAR_YEAR}`),
      h('thead', {}, h('tr', {}, [...'אבגדהוש'].map((letter) => h('th', { scope: 'col' }, `${letter}׳`)))),
      h('tbody', {}, Array.from({ length: cells.length / 7 }, (_w, w) => h('tr', {}, cells.slice(w * 7, w * 7 + 7).map(cell)))));
  };
  return h('div', { class: 'figure calendars' }, Array.from({ length: months }, page));
}

/** A clock whose hands can be dragged or moved with the arrow keys. `input` behaves like a text field. */
export function clockSetter({ onEnter }) {
  const { el: face, show } = clockFace(0);
  let time = 0;
  let touched = false;
  let locked = false;
  let dragging = null;

  const move = (delta) => {
    if (locked) return;
    touched = true;
    time = (((time + delta) % HALF_DAY) + HALF_DAY) % HALF_DAY;
    show(time);
  };
  const angleAt = (e) => {
    const box = face.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    return ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  };
  const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  function drag(e) {
    const angle = angleAt(e);
    if (dragging === 'minute') {
      // The shorter way around, so passing 12 also changes the hour, as on a real clock.
      const target = Math.round(angle / 6 / STEP) * STEP;
      move(((target - (time % 60) + 90) % 60) - 30);
    } else {
      const minutes = time % 60;
      move(Math.round((angle - minutes / 2) / 30) * 60 + minutes - time);
    }
  }

  face.addEventListener('pointerdown', (e) => {
    if (locked) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    const angle = angleAt(e);
    const [toHour, toMinute] = [apart(angle, time / 2), apart(angle, (time % 60) * 6)];
    const box = face.getBoundingClientRect();
    const far = Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2) > box.width * 0.28;
    dragging = far && toMinute <= toHour + 15 ? 'minute' : toHour <= toMinute + 15 ? 'hour' : 'minute';
    face.setPointerCapture(e.pointerId);
    drag(e);
  });
  face.addEventListener('pointermove', (e) => { if (dragging) drag(e); });
  for (const type of ['pointerup', 'pointercancel']) face.addEventListener(type, () => { dragging = null; });

  const KEYS = { ArrowRight: STEP, ArrowLeft: -STEP, ArrowUp: 60, ArrowDown: -60 };
  const button = (text, delta) => h('button', { class: 'btn btn-small', type: 'button', onclick: () => move(delta) }, text);
  const el = h('div', {
    class: 'clock-set', tabindex: 0, role: 'group', 'aria-label': 'שעון שאפשר לכוון',
    onkeydown: (e) => {
      if (e.target !== el) return;
      if (KEYS[e.key]) { e.preventDefault(); move(KEYS[e.key]); } else if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); onEnter(); }
    },
  }, face,
  h('div', { class: 'clock-buttons' },
    h('strong', { class: 'is-hour' }, 'שעות'), button('אחורה', -60), button('קדימה', 60),
    h('strong', { class: 'is-minute' }, 'דקות'), button('אחורה', -STEP), button('קדימה', STEP),
    h('p', { class: 'editor-note' }, 'גרור את המחוגים עם העכבר, או השתמש בכפתורים.')));

  return {
    el,
    input: {
      get value() { return touched ? clockText(time || HALF_DAY) : ''; },
      set value(_) { time = 0; touched = false; show(0); },
      set readOnly(on) { locked = on; for (const b of el.querySelectorAll('button')) b.disabled = on; },
      focus: (options) => el.focus(options),
      select() {},
    },
  };
}
