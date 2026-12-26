// Explanation cards, then three guided questions, then on to practice.
import { PracticeSession, drawGuided } from '../engine/session.js';
import { lessonState } from '../engine/progress.js';
import { h, rich } from '../ui/dom.js';
import { figureView } from '../ui/figures.js';
import { playRound } from '../ui/round.js';
import { canSpeak, hush } from '../ui/speech.js';

export async function lessonScreen(ctx, [id]) {
  const subject = ctx.subjects.find((s) => s.lessons.some((l) => l.id === id));
  if (!subject) return null;
  const entry = subject.lessons.find((l) => l.id === id);
  if (lessonState(ctx.store.player, subject.id, subject.lessons, entry) === 'locked') {
    return { redirect: `#/planet/${subject.id}` };
  }
  const lesson = await ctx.loadLesson(id);

  const holder = h('div', { class: 'panel lesson-panel' });
  const steps = h('ol', { class: 'steps', 'aria-hidden': 'true' });
  const total = lesson.cards.length + lesson.guided.length;
  const mark = (n) => steps.replaceChildren(...Array.from({ length: total }, (_, i) =>
    h('li', { class: i < n ? 'is-done' : i === n ? 'is-now' : null })));
  const guided = drawGuided(lesson, { speech: canSpeak() }); // drawn once, so going back shows the same questions
  let round = null;

  function showCard(i) {
    mark(i);
    const card = lesson.cards[i];
    const last = i === lesson.cards.length - 1;
    const forward = h('button', {
      class: 'btn btn-main', type: 'button', onclick: () => (last ? startGuided() : showCard(i + 1)),
    }, last ? 'עכשיו ננסה ביחד' : 'הבא');
    holder.replaceChildren(h('article', { class: 'card' },
      i === 0 && h('p', { class: 'goal' }, h('strong', {}, 'המטרה: '), rich(lesson.goal)),
      h('h2', {}, card.title),
      h('p', { class: 'card-text' }, rich(card.text)),
      figureView(card.figure),
      card.example && h('p', { class: 'example' }, rich(card.example)),
      h('div', { class: 'row actions' }, forward,
        i > 0 && h('button', { class: 'btn', type: 'button', onclick: () => showCard(i - 1) }, 'הקודם'))));
    forward.focus({ preventScroll: true });
  }

  function startGuided() {
    round = playRound({
      session: new PracticeSession(guided, { guided: true }),
      holder,
      subject: subject.id,
      onStart: (i) => mark(lesson.cards.length + i),
      onFinish: () => ctx.go(`#/practice/${id}`),
      onBack: () => showCard(lesson.cards.length - 1),
    });
  }

  return {
    title: lesson.title,
    theme: subject.id,
    back: `#/planet/${subject.id}`,
    el: h('section', { class: 'work' }, h('h1', { class: 'work-title' }, lesson.title), steps, holder),
    mounted: () => showCard(0),
    destroy: () => { round?.close(); hush(); },
  };
}
