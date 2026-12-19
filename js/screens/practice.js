// Ten questions dug out of a tunnel of blocks.
import { answerText } from '../engine/questions.js';
import { partState } from '../engine/missions.js';
import { describe, earn, finishPractice, lessonState, recordMistake, starsFor } from '../engine/progress.js';
import { PracticeSession, drawPractice } from '../engine/session.js';
import { h } from '../ui/dom.js';
import { flyOre } from '../ui/hud.js';
import { playRound } from '../ui/round.js';
import { play } from '../ui/sound.js';
import { canSpeak } from '../ui/speech.js';
import { blockUrl, gem, sprite, star } from '../ui/sprites.js';

// How big the uncovered ore looks in the tunnel.
const ORE_SIZE = { first: 0.85, hint: 0.65, shown: 0.45, returned: 0.55 };

export async function practiceScreen(ctx, [id]) {
  const { store } = ctx;
  const subject = ctx.subjects.find((s) => s.lessons.some((l) => l.id === id));
  if (!subject) return null;
  const entry = subject.lessons.find((l) => l.id === id);
  const home = `#/planet/${subject.id}`;
  const stateOf = (l) => lessonState(store.player, subject.id, subject.lessons, l);
  if (stateOf(entry) === 'locked') return { redirect: home };
  const lesson = await ctx.loadLesson(id);

  const last = store.player.lessons[id];
  const before = last?.stars ?? 0;
  const half = before === 3;
  const session = new PracticeSession(
    drawPractice(lesson, { lastIds: last?.lastIds, speech: canSpeak() }), { half });
  const holder = h('div', { class: 'panel' });
  const blocks = h('ol', { class: 'blocks', 'aria-hidden': 'true' });
  const digger = h('span', { class: 'digger' }, sprite('drill'), sprite('astronaut'));
  const count = h('p', { class: 'work-count' });
  let cracked = false;
  let round = null;

  function drawBlocks() {
    blocks.replaceChildren(...session.queue.map((_, i) => {
      const result = session.results[i];
      const now = i === session.index;
      const face = blockUrl(subject.id, { seed: i + 2, richness: result ? 0 : 0.3, cracked: now && cracked });
      return h('li', { class: `block${result ? ' is-dug' : ''}${now ? ' is-now' : ''}` },
        now && digger,
        h('span', { class: 'block-face', style: { 'background-image': face } }),
        ORE_SIZE[result] && h('span', { class: 'block-ore', style: { '--size': ORE_SIZE[result] } }, gem(subject.id)));
    }));
    if (session.finished) count.textContent = '';
    else if (session.current.returning) count.textContent = 'שאלה שחזרה אליך';
    else count.textContent = `שאלה ${session.index + 1} מתוך ${session.length}`;
  }

  function onResult(out, item) {
    if (out.firstMiss) {
      store.update((_, player) => recordMistake(player, {
        qid: item.qid, lessonId: item.lessonId, prompt: describe(item.question), answer: answerText(item.question),
      }));
    }
    cracked = out.status === 'wrong';
    drawBlocks();
    if (out.gained.points) {
      flyOre(blocks.children[session.index], ctx.hud.slot(subject.id), subject.id, out.gained.ore);
      store.update((_, player) => earn(player, subject.id, out.gained));
    }
  }

  function finish() {
    const fuel = store.update((_, player) => finishPractice(player, id, session));
    const newLevel = session.stars === 3 && before !== 3 && partState(store.player, subject).ready > 0;
    drawBlocks();
    play.win();
    const { stars, firstTry, length, points, ore } = session;
    const following = subject.lessons.find((l) => l.order === entry.order + 1);
    const nextOpen = following && stateOf(following) !== 'locked';
    const tip = stars === 1 ? 'שני כוכבים מקבלים על 7 תשובות נכונות בניסיון הראשון.'
      : 'שלושה כוכבים מקבלים על 9 תשובות נכונות בניסיון הראשון.';
    holder.replaceChildren(h('div', { class: 'summary' },
      h('h2', {}, stars === 3 ? 'מושלם! חפרת הכול' : stars === 2 ? 'עבודה מצוינת!' : 'סיימת את האתר!'),
      h('div', { class: 'stars stars-big', role: 'img', 'aria-label': `${stars} מתוך 3 כוכבים` }, [1, 2, 3].map((n) => star(n <= stars))),
      h('p', {}, `${firstTry} מתוך ${length} תשובות נכונות בניסיון הראשון.`),
      h('p', { class: 'reward reward-big' }, h('span', {}, `+${points} נקודות`), h('span', { class: 'reward-ore' }, `+${ore}`, gem(subject.id)),
        fuel > 0 && h('span', { class: 'reward-ore' }, `+${fuel}`, sprite('fuel'))),
      newLevel && h('p', {}, 'שלושה כוכבים! עכשיו אפשר לשפר את החללית ', h('a', { href: '#/hangar' }, 'בהאנגר'), '.'),
      half && h('p', { class: 'small' }, 'כבר היו לך 3 כוכבים בשיעור הזה, ולכן הפעם קיבלת חצי מהפרס, בלי דלק.'),
      !half && !fuel && h('p', { class: 'small' }, 'דלק מקבלים על כוכבים חדשים.'),
      starsFor(store.player, id) < 3 && h('p', { class: 'small' }, tip),
      h('div', { class: 'row actions' },
        h('a', { class: 'btn btn-main', href: nextOpen ? `#/lesson/${following.id}` : home }, nextOpen ? 'לשיעור הבא' : 'בחזרה לכוכב'),
        h('button', { class: 'btn', type: 'button', onclick: ctx.reload }, 'עוד סיבוב'),
        nextOpen && h('a', { class: 'btn', href: home }, 'בחזרה לכוכב'))));
    holder.querySelector('.btn-main').focus({ preventScroll: true });
  }

  return {
    title: `תרגול: ${lesson.title}`,
    theme: subject.id,
    back: home,
    leaveWarning: () => (session.finished || !session.results[0] ? null : {
      title: 'לצאת באמצע החפירה?',
      text: 'הנקודות והעפרות שאספת נשמרו. כוכבים מקבלים רק כשמסיימים את כל השאלות.',
      yes: 'לצאת',
      no: 'להמשיך לחפור',
    }),
    el: h('section', { class: 'work work-practice' },
      h('div', { class: 'work-head' }, h('h1', { class: 'work-title' }, lesson.title), count),
      holder,
      h('div', { class: 'tunnel' }, blocks)),
    mounted() {
      round = playRound({
        session, holder, subject: subject.id, onResult, onFinish: finish,
        onStart: () => { cracked = false; drawBlocks(); },
      });
    },
    destroy: () => round?.close(),
  };
}
