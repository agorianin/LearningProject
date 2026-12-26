// Pictures that go with cards and questions: letters, robot boards, programs, sums.
import { findCell, indents } from '../engine/robot.js';
import { calmMotion, h, wait } from './dom.js';
import { blockUrl, gem, sprite } from './sprites.js';
import { play } from './sound.js';
import { say } from './speech.js';
import { calendarFigure, clockFigure } from './time-figures.js';

/** Robot board. walk(run) animates a simulated run and ends with the robot where it stopped. */
export function board(grid) {
  const cells = grid.map((row) => [...row]);
  const cols = cells[0].length;
  const start = findCell(grid, 'S');
  const robot = h('div', { class: 'board-robot' }, sprite('robot'));
  const place = ({ r, c }) => { robot.style.setProperty('--r', r); robot.style.setProperty('--c', c); };
  if (start) place(start);
  const el = h('div', { class: 'board', dir: 'ltr', style: { '--cols': cols, '--rows': cells.length } },
    cells.flatMap((row, r) => row.map((ch, c) => h('div', {
      class: `cell${ch === '#' ? ' cell-rock' : ''}`,
      style: ch === '#' ? { 'background-image': blockUrl('math', { seed: r * 9 + c }) } : null,
    },
    ch === 'D' && gem('math'),
    !['S', 'D', '#', '.'].includes(ch) && h('span', { class: 'cell-label' }, ch)))),
    start && robot);
  let run = 0;

  return {
    el,
    reset() { run++; robot.classList.remove('is-stuck'); if (start) place(start); },
    async walk({ path, crash }) {
      const mine = ++run;
      robot.classList.remove('is-stuck');
      place(path[0]);
      const pace = calmMotion() ? 0 : Math.max(60, Math.min(230, 2600 / path.length));
      for (const step of path.slice(1)) {
        await wait(pace);
        if (mine !== run) return;
        place(step);
        if (pace) play.step();
      }
      await wait(pace ? 260 : 0);
      if (crash && mine === run) robot.classList.add('is-stuck');
    },
  };
}

/** Numbered lines. Robot programs are indented inside loops and conditions. */
export function program(lines, { indent = true, inline = false } = {}) {
  const depth = indent ? indents(lines) : [];
  return h('ol', { class: `code${inline ? ' code-inline' : ''}`, dir: 'rtl' }, lines.map((line, i) =>
    h('li', { class: line === '?' ? 'code-missing' : null }, h('span', { style: { '--depth': depth[i] ?? 0 } }, line))));
}

// Digits one under the other, as on paper.
const column = ({ rows, op }) => h('div', { class: 'figure figure-column', dir: 'ltr' },
  rows.map((row, i) => h('div', { class: 'column-row' },
    h('span', { class: 'column-op' }, i === rows.length - 1 ? op : ''), [...row].map((digit) => h('span', {}, digit)))));

// A bar cut into equal parts, some of them filled.
const fraction = ({ parts, filled }) => h('div', { class: 'figure figure-fraction', dir: 'ltr' },
  Array.from({ length: Number(parts) }, (_, i) => h('span', { class: i < Number(filled) ? 'is-filled' : null })));

export function figureView(figure) {
  if (!figure) return null;
  switch (figure.kind) {
    case 'emoji':
      return h('div', { class: 'figure figure-emoji', 'aria-hidden': 'true' }, figure.value);
    case 'sum':
      return h('div', { class: 'figure figure-sum', dir: 'ltr' }, Array(Number(figure.times)).fill(figure.value).join(' + '));
    case 'letters':
      return h('div', { class: 'figure letters', dir: 'ltr' }, figure.items.map((item) =>
        h('button', { class: 'letter', type: 'button', lang: 'en', onclick: () => say(`${item.big}. As in ${item.word}.`) },
          h('span', { class: 'letter-pair' }, item.big, h('span', { class: 'letter-small' }, item.small)),
          h('span', { class: 'letter-emoji', 'aria-hidden': 'true' }, item.emoji),
          h('span', { class: 'letter-word' }, item.word),
          h('span', { class: 'letter-he', dir: 'rtl', lang: 'he' }, item.he))));
    case 'words':
      return h('div', { class: 'figure letters', dir: 'ltr' }, figure.items.map((item) =>
        h('button', { class: 'letter word-card', type: 'button', lang: 'en', onclick: () => say(item.word) },
          h('span', { class: 'letter-emoji', 'aria-hidden': 'true' }, item.emoji),
          h('span', { class: 'letter-word' }, item.word),
          h('span', { class: 'letter-he', dir: 'rtl', lang: 'he' }, item.he))));
    case 'steps':
      return h('div', { class: 'figure' }, program(figure.lines, { indent: false }));
    case 'column':
      return column(figure);
    case 'fraction':
      return fraction(figure);
    case 'clock':
      return clockFigure(figure);
    case 'calendar':
      return calendarFigure(figure);
    case 'program':
      return h('div', { class: 'figure figure-program' },
        figure.code && program(figure.code), figure.grid && board(figure.grid).el);
    default:
      return null;
  }
}
