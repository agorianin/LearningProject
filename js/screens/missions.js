// The mission map: a chain of beacons to light again.
import { activeParts, countStars, flightsLeft, missionStars, missionState, openExams, strengthNeeded, strengthOf } from '../engine/missions.js';
import { AREAS, LEVELS } from '../levels.js';
import { h } from '../ui/dom.js';
import { NO_FUEL, fact, starRow } from '../ui/ship-view.js';
import { beacon, rocket, sprite } from '../ui/sprites.js';

export function missionsScreen({ store, subjects }, [areaId]) {
  const { player } = store;
  const state = (n) => missionState(player, subjects, n);
  const ready = AREAS.filter((a) => a.from <= LEVELS.length);
  const next = LEVELS.findIndex((_, i) => state(i + 1) !== 'done') + 1; // 0 when all are done
  const area = ready.find((a) => a.id === areaId) ?? ready.find((a) => next >= a.from && next <= a.to) ?? ready.at(-1);
  const coming = AREAS.find((a) => a.from > LEVELS.length);
  const fuel = flightsLeft(player, subjects);
  const exam = openExams(player, subjects)[0];

  const NOTES = { exam: 'מחכה לעוד מבחן שתעבור', stars: 'מחכה ל-3 כוכבים במשימה הקודמת' };
  const spot = (level, i) => {
    const n = i + 1;
    const s = state(n);
    const open = s === 'open' || s === 'done';
    const count = countStars(missionStars(player, n));
    const inside = [
      n === next && open && h('span', { class: 'beacon-ship' }, rocket(player.parts, { flame: true })),
      h('span', { class: 'beacon' }, beacon({ lit: s === 'done' }), !open && sprite('lock')),
      h('span', { class: 'site-title' }, `${n}. ${level.name}`),
      open ? starRow(count) : (n === next || n === next + 1) && h('span', { class: 'site-note' }, NOTES[s]),
      open && h('span', { class: 'site-note' }, `חוזק לכוכב השלישי: ${strengthNeeded(n)}`),
    ];
    return h('li', { class: `mission mission-${s}${level.boss ? ' has-boss' : ''}` }, open ? h('a', { href: `#/mission/${n}` }, inside) : h('div', {}, inside));
  };

  let hint = 'הדלק את כל המגדלורים! כל מבחן שאתה עובר פותח עוד משימה.';
  if (!next) hint = 'כל המגדלורים דולקים! משימות חדשות בדרך.';
  else if (state(next) === 'exam') hint = exam ? null : 'כדי לפתוח את המשימה הבאה, סיים 5 שיעורים בכוכב אחד ועבור את המבחן שלו.';
  else if (!fuel) hint = NO_FUEL;

  return {
    title: 'משימות החלל',
    back: '#/',
    el: h('section', { class: 'missions' },
      h('div', { class: 'surface-head' },
        h('h1', {}, 'משימות החלל'),
        ready.length > 1 && h('nav', { class: 'worlds', 'aria-label': 'אזורים' }, ready.map((a) =>
          h('a', { class: 'btn', href: `#/missions/${a.id}`, 'aria-current': a === area ? 'page' : null }, a.name))),
        h('ul', { class: 'facts' },
          fact('fuel', fuel, 'טיסות בדלק'),
          fact('power', strengthOf(activeParts(player, subjects)), 'חוזק החללית'),
          h('li', {}, h('a', { class: 'btn btn-small', href: '#/hangar' }, 'לשפר בהאנגר')))),
      h('div', { class: 'chain-area' },
        h('h2', {}, area.name),
        h('ol', { class: 'chain' }, LEVELS.map(spot).slice(area.from - 1, area.to))),
      h('p', { class: 'missions-hint' },
        hint ?? ['מבחן שכבר פתוח לך יפתח את המשימה הבאה: ',
          h('a', { href: `#/exam/${exam.exam.id}` }, `${exam.exam.kind === 'final' ? 'מבחן מסכם' : `מבחן עולם ${exam.exam.world}`} ב${exam.subject.name}`)],
        coming && h('span', { class: 'missions-coming' }, `האזור הבא, ${coming.name}, ייפתח בקרוב.`))),
  };
}
