// One mission: the briefing before take-off.
import { STARS, extraShield, flightsLeft, missionStars, missionState, strengthNeeded } from '../engine/missions.js';
import { LEVELS } from '../levels.js';
import { h } from '../ui/dom.js';
import { NO_FUEL, amount, strengthen, wayForward } from '../ui/ship-view.js';
import { beacon, captain, rocket, sprite, star } from '../ui/sprites.js';

export const goals = (n) => [
  [STARS.reached, 'להגיע למגדלור'],
  [STARS.shield, 'להגיע עם חצי מהמגן לפחות'],
  [STARS.core, `לשבור את השריון של המגדלור (חוזק ${strengthNeeded(n)})`],
];

export function missionScreen({ store, subjects }, [number]) {
  const n = Number(number);
  const level = LEVELS[n - 1];
  if (!level) return null;
  const { player } = store;
  if (!['open', 'done'].includes(missionState(player, subjects, n))) return { redirect: '#/missions' };
  const earned = missionStars(player, n);
  const fuel = flightsLeft(player, subjects);
  const extra = extraShield(player, n);
  const better = strengthen(player, subjects, n);

  return {
    title: level.name,
    back: '#/missions',
    el: h('section', { class: 'work' },
      h('div', { class: 'work-head' }, h('h1', { class: 'work-title' }, `משימה ${n}: ${level.name}`)),
      h('div', { class: 'panel briefing' },
        h('div', { class: 'briefing-picture' },
          beacon({ lit: earned[STARS.core] }), level.boss && captain(), rocket(player.parts, { flame: true })),
        h('div', { class: 'summary' },
          h('p', {}, level.story),
          h('ul', { class: 'goals' }, goals(n).map(([i, text]) => h('li', { class: earned[i] ? 'is-earned' : null }, star(earned[i]), text))),
          wayForward(player, subjects, n),
          extra > 0 && h('p', { class: 'small' }, `קיבלת מגן נוסף למשימה הזאת: ${extra} נקודות מגן.`),
          !fuel && h('p', { class: 'way' }, sprite('fuel'), NO_FUEL),
          h('div', { class: 'row actions' },
            better && h('a', { class: 'btn btn-main', href: better.href }, better.label),
            fuel > 0 && h('a', { class: `btn${better ? '' : ' btn-main'}`, href: `#/flight/${n}` }, 'לטיסה!'),
            h('a', { class: 'btn', href: '#/missions' }, 'למפת המשימות')),
          better && earned[STARS.reached] && earned[STARS.shield] && h('p', { class: 'small' }, 'עד שהחללית תתחזק, טיסה לא תיתן כאן כוכב חדש.'),
          fuel > 0 && h('p', { class: 'small' }, `יש לך דלק ל${fuel > 1 ? '-' : ''}${amount(fuel, 'טיסה אחת', 'טיסות')}. טיסה שנותנת כוכב חדש מחזירה את הדלק שלה.`)))),
    mounted() { document.querySelector('.briefing .btn-main')?.focus({ preventScroll: true }); },
  };
}
