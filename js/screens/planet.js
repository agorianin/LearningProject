// One subject: five mining sites and a launch pad (the exam) per world.
import {
  LESSONS_PER_WORLD, PASS_GRADE, bestGrade, examState, examsFor, lessonState, starsFor, worldOf,
} from '../engine/progress.js';
import { h } from '../ui/dom.js';
import { blockUrl, rocket, sprite, star } from '../ui/sprites.js';

export function planetScreen({ store, subjects }, [subjectId, worldParam]) {
  const subject = subjects.find((s) => s.id === subjectId);
  if (!subject) return null;
  const { player } = store;
  const { lessons } = subject;
  const exams = examsFor(subjectId, lessons);
  const worlds = Math.max(1, ...lessons.map(worldOf));
  const state = (l) => lessonState(player, subjectId, lessons, l);
  const next = lessons.find((l) => state(l) === 'open');
  const world = Math.min(worlds, Math.max(1, Number(worldParam) || (next ? worldOf(next) : 1)));
  const worldExam = exams.find((e) => e.kind === 'world' && e.world === world);
  const final = exams.find((e) => e.kind === 'final' && e.world === world);

  const site = (_, i) => {
    const order = (world - 1) * LESSONS_PER_WORLD + i + 1;
    const lesson = lessons.find((l) => l.order === order);
    const s = lesson ? state(lesson) : 'soon';
    const stars = lesson ? starsFor(player, lesson.id) : 0;
    const open = s === 'open' || s === 'done';
    const richness = s === 'done' ? 1 : s === 'open' ? 0.5 : 0;
    const inside = [
      h('span', {
        class: 'site-block',
        style: { 'background-image': blockUrl(subjectId, { seed: order, richness, dark: open ? 0 : 0.45 }) },
      }, open ? h('span', { class: 'site-number' }, String(order)) : s === 'locked' ? sprite('lock') : null),
      s === 'open' && lesson === next && h('span', { class: 'site-here' }, sprite('astronaut')),
      h('span', { class: 'site-title' }, lesson?.title ?? 'בקרוב'),
      s === 'done' && h('span', { class: 'stars', role: 'img', 'aria-label': `${stars} מתוך 3 כוכבים` }, [1, 2, 3].map((n) => star(n <= stars))),
      s === 'locked' && h('span', { class: 'site-note' }, 'נפתח אחרי השיעור הקודם'),
    ];
    return h('li', { class: `site site-${s}`, style: { '--i': i } },
      open ? h('a', { href: `#/lesson/${lesson.id}` }, inside) : h('div', {}, inside));
  };

  const examCard = (exam, label) => {
    const s = examState(player, subjectId, exam);
    const best = bestGrade(player, exam.id);
    const trial = bestGrade(player, exam.id, { trial: true });
    let note = `עוברים עם ציון ${PASS_GRADE}`;
    if (best !== null) note = `הציון הטוב ביותר: ${best}`;
    else if (trial !== null) note = `ציון במבחן הניסיון: ${trial}`;
    else if (s === 'locked') note = 'נפתח אחרי שמסיימים את השיעורים';
    const inside = [
      h('span', { class: 'pad-rocket' }, rocket(player.upgrades, { className: s === 'locked' ? 'is-dim' : '' })),
      h('span', { class: 'pad-base' }),
      h('span', { class: 'site-title' }, exam.full ? label : `${label} (ניסיון)`),
      h('span', { class: 'site-note' }, note),
    ];
    return h('li', { class: `site pad site-${s}` },
      s === 'locked' ? h('div', {}, inside) : h('a', { href: `#/exam/${exam.id}` }, inside));
  };

  return {
    title: subject.planet,
    back: '#/',
    theme: subjectId,
    el: h('section', { class: 'surface' },
      h('div', { class: 'surface-head' },
        h('h1', {}, `${subject.planet}: ${subject.name}`),
        worlds > 1 && h('nav', { class: 'worlds', 'aria-label': 'עולמות' }, Array.from({ length: worlds }, (_, i) =>
          h('a', { class: 'btn', href: `#/planet/${subjectId}/${i + 1}`, 'aria-current': i + 1 === world ? 'page' : null }, `עולם ${i + 1}`)))),
      h('div', { class: 'ground', style: { 'background-image': blockUrl(subjectId, { seed: 50 }) } }),
      h('ol', { class: 'sites' },
        Array.from({ length: LESSONS_PER_WORLD }, site),
        examCard(worldExam, `מבחן עולם ${world}`),
        final && examCard(final, 'מבחן מסכם'))),
  };
}
