// Pieces about the ship and its missions that several screens show.
import { lessonsToImprove, missionStars, strengthGap, strengthNeeded } from '../engine/missions.js';
import { h } from './dom.js';
import { sprite, star } from './sprites.js';

/** "One thing" or "3 things". */
export const amount = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

export const starRow = (count, className = 'stars') => h('div', { class: className, role: 'img', 'aria-label': `${count} מתוך 3 כוכבים` },
  [1, 2, 3].map((n) => star(n <= count)));

export const fact = (icon, value, label) => h('li', { class: 'fact' }, sprite(icon), h('strong', {}, String(value)), label);

/** What to do so that the ship is strong enough for the third star of level n. */
export function wayForward(player, subjects, n) {
  const gap = strengthGap(player, subjects, n);
  if (!gap.missing) return h('p', { class: 'way is-ready' }, sprite('power'), `החללית חזקה מספיק לכוכב השלישי: חוזק ${gap.strength} מתוך ${strengthNeeded(n)}.`);
  const lessons = gap.lessons ? lessonsToImprove(player, subjects).slice(0, 4) : [];
  return h('div', { class: 'way' },
    h('p', {}, sprite('power'), h('span', {}, 'חוזק החללית: ', h('strong', {}, String(gap.strength)), `. לכוכב השלישי צריך `, h('strong', {}, String(strengthNeeded(n))), '.')),
    gap.buildable > 0 && h('p', {}, `${amount(gap.buildable, 'שיפור אחד כבר מחכה', 'שיפורים כבר מחכים')} לך בהאנגר. `, h('a', { href: '#/hangar' }, 'לבנות עכשיו')),
    gap.needOre > 0 && h('p', {}, `ל${amount(gap.needOre, 'שיפור אחד', 'שיפורים')} חסרות לך עפרות. אוספים אותן בתרגול של אותו כוכב.`),
    gap.lessons > 0 && h('p', {}, `${gap.buildable || gap.needOre ? 'אחר כך צריך' : 'צריך'} עוד ${amount(gap.lessons, 'שיעור אחד', 'שיעורים')} עם 3 כוכבים. למשל:`),
    lessons.length > 0 && h('ul', { class: 'improve' }, lessons.map(({ subject, lesson, stars }) =>
      h('li', {}, h('a', { href: `#/${stars ? 'practice' : 'lesson'}/${lesson.id}` },
        h('span', {}, `${subject.name}: ${lesson.title}`), stars ? starRow(stars) : h('span', { class: 'is-new-lesson' }, 'שיעור חדש'))))));
}

/** What helps more than another flight now: building what is ready, or a lesson when this ship
    cannot get the only star that is left. Null when flying is the right thing to do. */
export function strengthen(player, subjects, n) {
  const { missing, buildable } = strengthGap(player, subjects, n);
  const [reached, shield, core] = missionStars(player, n);
  if (!missing || core) return null;
  if (buildable) return { href: '#/hangar', label: 'לשפר בהאנגר' };
  if (!reached || !shield) return null;
  const [best] = lessonsToImprove(player, subjects);
  return best ? { href: `#/${best.stars ? 'practice' : 'lesson'}/${best.lesson.id}`, label: 'לשיעור שמחזק' } : null;
}

export const NO_FUEL = 'אין דלק. כל כוכב חדש בשיעור וכל ציון טוב יותר במבחן נותנים דלק.';
