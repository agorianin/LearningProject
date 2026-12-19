// The bar at the top: player, level, ore, and the way to every other place.
import { flightsLeft } from '../engine/missions.js';
import { levelFor } from '../engine/progress.js';
import { calmMotion, h } from './dom.js';
import { setSound } from './sound.js';
import { gem, sprite } from './sprites.js';

export const RANKS = ['צוער', 'חופר', 'נווט', 'טייס', 'חוקר', 'מהנדס', 'קברניט', 'מפקד', 'אדמירל', 'אגדת חלל'];
export const rankFor = (level) => RANKS[Math.min(level, RANKS.length) - 1];

export function createHud({ store, subjects }) {
  const name = h('span', { class: 'hud-name' });
  const level = h('span', { class: 'hud-level' });
  const fill = h('span', { class: 'bar-fill' });
  const points = h('span', { class: 'hud-points' });
  const ores = new Map(subjects.map((s) => [s.id, h('span', { class: 'ore-count' })]));
  const slots = new Map(subjects.map((s) => [s.id, h('li', { class: 'ore', title: s.ore }, gem(s.id), ores.get(s.id))]));
  const fuel = h('span', { class: 'ore-count' });
  const tank = h('li', { class: 'ore tank', title: 'דלק לטיסות' }, sprite('fuel'), fuel);
  const warning = h('p', { class: 'warning', role: 'alert', hidden: true });
  const sound = h('button', {
    class: 'icon-btn', type: 'button',
    onclick: () => store.update((save) => { save.settings.sound = !save.settings.sound; }),
  });

  const el = h('header', { class: 'hud' },
    h('div', { class: 'hud-player' }, sprite('astronaut'),
      h('div', {}, h('div', { class: 'hud-line' }, name, level), h('div', { class: 'bar' }, fill), points)),
    h('ul', { class: 'ores', 'aria-label': 'העפרות והדלק שלך' }, [...slots.values()], tank),
    h('nav', { class: 'hud-nav' },
      h('a', { class: 'icon-btn', href: '#/' }, sprite('map'), 'מפה'),
      h('a', { class: 'icon-btn', href: '#/hangar' }, sprite('rocket'), 'האנגר'),
      h('a', { class: 'icon-btn', href: '#/missions' }, sprite('star'), 'משימות'),
      sound,
      h('a', { class: 'icon-btn', href: '#/parent' }, sprite('gear'), 'הורים')));

  /** Shows a number, and lets it jump when it changed. */
  function show(slot, span, value) {
    const text = String(value);
    if (span.textContent !== '' && span.textContent !== text && !calmMotion()) {
      slot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 260);
    }
    span.textContent = text;
  }

  function refresh() {
    const { player, save } = store;
    const now = levelFor(player.points);
    name.textContent = player.nickname || 'אסטרונאוט';
    level.textContent = `${rankFor(now.level)}, דרגה ${now.level}`;
    fill.style.inlineSize = `${Math.round(now.share * 100)}%`;
    points.textContent = `${player.points} נקודות, עוד ${now.to - player.points} לדרגה הבאה`;
    for (const [id, span] of ores) show(slots.get(id), span, player.ore[id] ?? 0);
    show(tank, fuel, flightsLeft(player, subjects));
    const on = save.settings.sound;
    setSound(on);
    sound.replaceChildren(sprite(on ? 'speaker' : 'speaker_off', { palette: { o: '#f5f7ff' } }), on ? 'צליל פועל' : 'צליל כבוי');
    warning.hidden = !store.problem;
    warning.textContent = store.problem === 'unreadable'
      ? 'לא הצלחנו לקרוא את המשחק השמור, ולכן התחלנו מחדש. העותק הישן נשמר בדפדפן. אפשר לטעון גיבוי במסך ההורים.'
      : 'הדפדפן לא מצליח לשמור את ההתקדמות. כדאי להוריד גיבוי במסך ההורים.';
  }
  refresh();
  store.onChange(refresh);
  return { el, warning, slot: (subject) => slots.get(subject) };
}

/** Ore flies from a block to its counter in the bar. */
export function flyOre(from, to, subject, count) {
  if (calmMotion() || !from || !to) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const piece = h('div', { class: 'flying', style: { left: `${a.left + a.width / 2}px`, top: `${a.top + a.height / 2}px` } }, gem(subject));
    document.body.append(piece);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const side = (i - (count - 1) / 2) * 60;
    piece.animate([
      { transform: 'translate(-50%,-50%) scale(1)' },
      { transform: `translate(calc(-50% + ${side}px), calc(-50% - 60px)) scale(1.3)`, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)` },
    ], { duration: 750 + i * 110, easing: 'ease-in-out' }).finished.finally(() => piece.remove());
  }
}
