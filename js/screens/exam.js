// A graded exam: one try per question, no hints, everything reviewed at the end.
import { countStars, missionStars, missionState, passedExams } from '../engine/missions.js';
import { PASS_GRADE, bestGrade, examState, examsFor, finishExam } from '../engine/progress.js';
import { ExamSession, drawExam } from '../engine/session.js';
import { LEVELS } from '../levels.js';
import { h, rich } from '../ui/dom.js';
import { board, figureView } from '../ui/figures.js';
import { answerView, questionView, retryText, reward } from '../ui/question-view.js';
import { play } from '../ui/sound.js';
import { canSpeak, hush } from '../ui/speech.js';
import { rocket, sprite } from '../ui/sprites.js';

function verdict(grade) {
  if (grade >= 95) return 'מצוין, מפקד!';
  if (grade >= 80) return 'טוב מאוד!';
  return grade >= PASS_GRADE ? 'עברת את המבחן!' : 'עוד קצת תרגול ותצליח';
}

export async function examScreen(ctx, [examId = '']) {
  const { store } = ctx;
  const subject = ctx.subjects.find((s) => examId.startsWith(`${s.id}-`));
  const exam = subject && examsFor(subject.id, subject.lessons).find((e) => e.id === examId);
  if (!exam) return null;
  const home = `#/planet/${subject.id}/${exam.world}`;
  if (examState(store.player, subject.id, exam) === 'locked') return { redirect: home };
  const lessons = await Promise.all(exam.lessonIds.map(ctx.loadLesson));
  const session = new ExamSession(drawExam(lessons, { length: exam.length, speech: canSpeak() }));
  const name = `${exam.kind === 'final' ? 'מבחן מסכם' : `מבחן עולם ${exam.world}`} ב${subject.name}`;

  const holder = h('div', { class: 'panel' });
  const lights = h('ol', { class: 'lights', 'aria-hidden': 'true' });
  const count = h('p', { class: 'work-count' });
  let view = null;
  let started = false;

  const drawLights = () => lights.replaceChildren(...session.items.map((_, i) =>
    h('li', { class: i < session.index ? 'is-done' : i === session.index && started ? 'is-now' : null })));

  function intro() {
    drawLights();
    const start = h('button', { class: 'btn btn-main', type: 'button', onclick: () => { started = true; ask(); } }, 'להתחיל במבחן');
    holder.replaceChildren(h('div', { class: 'summary' },
      h('h2', {}, 'לפני שמתחילים'),
      h('ul', { class: 'rules' },
        h('li', {}, `${session.items.length} שאלות, בלי רמזים.`),
        h('li', {}, 'לכל שאלה יש ניסיון אחד. בדוק את התשובה לפני שאתה שולח.'),
        h('li', {}, `הציון הוא מ-0 עד 100. עוברים עם ${PASS_GRADE}.`),
        h('li', {}, 'אפשר לגשת שוב, והציון הטוב ביותר קובע.')),
      !exam.full && h('p', { class: 'small' }, 'זה מבחן ניסיון, כי עדיין לא כל השיעורים של העולם הזה מוכנים. המבחן האמיתי ייפתח כשיהיו 5 שיעורים.'),
      h('div', { class: 'row actions' }, start, h('a', { class: 'btn', href: home }, 'עוד לא'))));
    start.focus({ preventScroll: true });
  }

  function ask() {
    view?.removed();
    hush();
    drawLights();
    if (session.finished) { finish(); return; }
    count.textContent = `שאלה ${session.index + 1} מתוך ${session.items.length}`;
    const { question } = session.current;
    const current = questionView({
      question,
      submitLabel: 'שלח תשובה',
      onSubmit: (raw) => {
        const out = session.submit(raw);
        if (out.status !== 'retry') { ask(); return; }
        current.message('retry', h('p', {}, retryText(out)));
        current.focus();
      },
    });
    current.addAction(h('button', {
      class: 'btn btn-quiet', type: 'button', onclick: () => { session.submit(null); ask(); },
    }, 'אני לא יודע'));
    view = current;
    holder.replaceChildren(current.el);
    current.mounted();
  }

  /** A passed exam can open a mission. Compares the missions before and after it. */
  const openMissions = () => LEVELS.map((_, i) => i + 1).filter((n) => missionState(store.player, ctx.subjects, n) === 'open');

  function missionNews(openBefore, passedBefore) {
    const opened = openMissions().find((n) => !openBefore.includes(n));
    if (opened) return h('p', { class: 'way is-ready' }, sprite('star'), h('span', {}, 'נפתחה משימת חלל חדשה: ', h('a', { href: `#/mission/${opened}` }, LEVELS[opened - 1].name)));
    if (passedExams(store.player, ctx.subjects) === passedBefore) return null;
    const waiting = LEVELS.findIndex((_, i) => countStars(missionStars(store.player, i + 1)) < 3) + 1;
    return waiting > 0 && h('p', { class: 'way' }, `המבחן הזה יפתח עוד משימת חלל, אחרי שיהיו לך 3 כוכבים במשימה ${waiting}.`);
  }

  function finish() {
    view = null;
    const openBefore = openMissions();
    const passedBefore = passedExams(store.player, ctx.subjects);
    const before = bestGrade(store.player, exam.id, { trial: !exam.full });
    const gained = store.update((_, player) => finishExam(player, subject.id, exam, session));
    const { grade } = session;
    const good = grade >= PASS_GRADE;
    let compare = '';
    if (before !== null) compare = grade > before ? ` שיפרת את הציון שלך, שהיה ${before}!` : ` הציון הטוב ביותר שלך נשאר ${before}.`;
    count.textContent = '';
    if (good) play.launch(); else play.crack();
    holder.replaceChildren(h('div', { class: 'summary' },
      h('div', { class: 'grade-row' },
        h('div', { class: `launch${good ? ' is-flying' : ''}` }, rocket(store.player.parts, { flame: good })),
        h('div', {},
          h('p', { class: `grade${good ? '' : ' is-low'}` }, String(grade)),
          h('h2', {}, verdict(grade)),
          h('p', {}, `${session.correctCount} תשובות נכונות מתוך ${session.items.length}.${compare}`),
          reward(subject.id, gained))),
      missionNews(openBefore, passedBefore),
      h('div', { class: 'row actions' },
        h('a', { class: 'btn btn-main', href: home }, 'בחזרה לכוכב'),
        h('button', { class: 'btn', type: 'button', onclick: ctx.reload }, 'מבחן נוסף')),
      h('h3', {}, 'מה ענית'),
      h('ol', { class: 'review' }, session.answers.map(reviewItem))));
    holder.querySelector('.btn-main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function reviewItem({ question, given, correct, expected }) {
    const english = question.lang === 'en';
    return h('li', { class: correct ? 'is-right' : 'is-wrong' },
      h('p', { class: 'review-prompt' }, rich(question.prompt)),
      question.sentence && h('p', { class: english ? 'run-latin' : null, dir: english ? 'ltr' : 'rtl' }, question.sentence),
      question.type === 'robot' ? board(question.grid).el : figureView(question.figure),
      h('p', {}, h('strong', {}, correct ? 'נכון: ' : 'התשובה שלך: '),
        given === null ? 'לא ענית' : answerView(question, String(given).trim())),
      !correct && h('p', {}, h('strong', {}, 'התשובה הנכונה: '), answerView(question, expected)),
      !correct && h('p', { class: 'small' }, rich(question.explain)));
  }

  return {
    title: name,
    theme: subject.id,
    back: home,
    leaveWarning: () => (!started || session.finished ? null : {
      title: 'לצאת באמצע המבחן?',
      text: 'אם תצא עכשיו, המבחן הזה לא ייחשב ולא תקבל ציון.',
      yes: 'לצאת',
      no: 'להמשיך במבחן',
    }),
    el: h('section', { class: 'work work-exam' },
      h('div', { class: 'work-head' }, h('h1', { class: 'work-title' }, name), count), lights, holder),
    mounted: intro,
    destroy: () => { view?.removed(); hush(); },
  };
}
