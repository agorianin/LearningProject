// One question on screen: the prompt, the right kind of input, and a feedback area.
import { answerText } from '../engine/questions.js';
import { parseClock } from '../engine/time.js';
import { h, rich } from './dom.js';
import { board, figureView, program } from './figures.js';
import { gem, sprite } from './sprites.js';
import { say } from './speech.js';
import { clockFace, clockSetter } from './time-figures.js';

const RETRY = {
  empty: 'קודם כתוב תשובה, ואז לחץ Enter.',
  same: 'זאת אותה תשובה. נסה תשובה אחרת.',
  digits: 'כאן כותבים מספר בספרות, למשל 12.',
  clock: ['כאן כותבים שעה בספרות, עם נקודתיים באמצע, למשל ', '4:05', '.'],
  date: ['כאן כותבים תאריך במספרים: קודם היום ואחריו החודש, למשל ', '5.3', '.'],
  weekday: 'כאן כותבים את השם של היום, למשל שבת.',
  month: 'כאן כותבים את השם של החודש, במילה אחת.',
  hands: 'קודם הזז את המחוגים, ואז לחץ על בדיקה.',
  'keyboard-he': ['המקלדת כתבה באנגלית. לחץ על ', 'Alt', ' ו-', 'Shift', ' ביחד, ונסה שוב בעברית.'],
  'keyboard-en': ['המקלדת כתבה בעברית. לחץ על ', 'Alt', ' ו-', 'Shift', ' ביחד, ונסה שוב באנגלית.'],
};
const COMMAND = {
  unknown: 'אני לא מכיר את הפקודה הזאת. הפקודות הן: ימינה, שמאלה, למעלה, למטה.',
  'repeat-count': 'אחרי המילה חזור צריך לכתוב מספר.',
  'missing-end': 'חסרה המילה סוף שסוגרת את השורה הזאת.',
  'extra-end': 'יש כאן סוף בלי התחלה לפניו.',
  condition: 'תנאי כותבים כך: אם פנוי ימינה, או: אם חסום ימינה.',
  else: 'אחרת כותבים רק בתוך אם.',
  define: 'אחרי המילה פקודה כותבים שם חדש, במילה אחת.',
};
const WRONG = {
  spelling: 'כמעט! המילה נכונה, אבל יש טעות קטנה בכתיב.',
  case: 'זאת האות הנכונה, אבל בגודל הלא נכון. בדוק: גדולה או קטנה?',
  hour: 'הדקות נכונות! בדוק שוב את השעה.',
  minutes: 'השעה נכונה! בדוק שוב את הדקות.',
  'half-day': 'כמעט! בדוק: בוקר או ערב? בשעון של 24 שעות, אחרי הצהריים מוסיפים 12.',
  day: 'החודש נכון! בדוק שוב את היום.',
  month: 'היום נכון! בדוק שוב את החודש.',
  'no-such-date': 'אין תאריך כזה בלוח השנה. בדוק כמה ימים יש בחודש.',
  'crash-rock': 'הרובוט נתקע בסלע.',
  'crash-edge': 'הרובוט הגיע לקצה הלוח ולא יכול להמשיך.',
  'crash-too-long': 'התוכנית ארוכה מדי, והרובוט התעייף באמצע.',
  'not-there': 'הרובוט עצר לפני שהגיע ליהלום.',
  'too-many': 'הרובוט הגיע, אבל היו יותר מדי פקודות.',
};
const KEYS = new Set(['Alt', 'Shift', 'Enter']);
const withKeys = (parts) => [parts].flat().map((p) => (KEYS.has(p) ? h('kbd', { dir: 'ltr' }, p) : /^\d/.test(p) ? h('bdi', { class: 'run run-math', dir: 'ltr' }, p) : p));

/** How an answer about time is written, shown under its box. */
const FORMAT = {
  clock: ({ hours24 }) => ['כותבים כך: ', hours24 ? '16:05' : '4:05'],
  date: () => ['כותבים יום ואחריו חודש, כך: ', '5.3'],
};
const inDigits = (question) => question.type === 'time' && Object.hasOwn(FORMAT, question.unit);

export function retryText(result) {
  if (result.reason === 'command') return [`שורה ${result.detail.line}: `, COMMAND[result.detail.reason]];
  return withKeys(RETRY[result.reason] ?? RETRY.empty);
}
export const wrongText = (result) => WRONG[result.reason] ?? 'עוד לא. נסה שוב.';

/** Shows an answer: code as numbered lines, English left to right. */
export function answerView(question, text = answerText(question)) {
  if (question.type === 'robot') {
    return program(String(text).split('\n'), { inline: true });
  }
  if (question.set) {
    const minutes = parseClock(text);
    return minutes === null ? text : h('span', { class: 'answer-clock' }, clockFace(minutes).el);
  }
  const latin = question.lang === 'en' || question.type === 'listen';
  const ltr = latin || question.type === 'math' || inDigits(question);
  return h('bdi', { class: `answer${latin ? ' run-latin' : ''}`, dir: ltr ? 'ltr' : 'auto' },
    question.type === 'choice' ? rich(text) : text);
}

function robotEditor(question) {
  const gutter = h('div', { class: 'editor-lines', 'aria-hidden': 'true' });
  const area = h('textarea', {
    class: 'editor-area', dir: 'rtl', rows: 1, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'התוכנית של הרובוט',
  });
  const lines = () => {
    const n = Math.max(Math.min(question.maxCommands, 5), area.value.split('\n').length);
    area.rows = n;
    gutter.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', {}, String(i + 1))));
  };
  area.addEventListener('input', lines);
  lines();
  return {
    input: area,
    el: h('div', { class: 'editor-wrap' },
      h('div', { class: 'editor' }, gutter, area),
      h('p', { class: 'editor-note' }, question.maxCommands === 1 ? 'פקודה אחת.'
        : `עד ${question.maxCommands} פקודות, כל אחת בשורה חדשה.${question.solution ? ' סוף לא נספר.' : ''}`)),
    refresh: lines,
  };
}

/**
 * onSubmit(value) runs when an answer is given; onNext() when the player continues.
 * The screen decides what happens and calls message(), lock() and done().
 */
export function questionView({ question, onSubmit, onNext, submitLabel }) {
  const english = question.lang === 'en' || question.type === 'listen';
  const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const submit = h('button', { class: 'btn btn-main', type: 'submit' }, submitLabel ?? (question.type === 'robot' ? 'הפעל את הרובוט' : 'בדיקה'));
  const actions = h('div', { class: 'row actions' }, question.type !== 'choice' && submit);
  let locked = false;
  let robotBoard = null;
  let editor = null;
  let input = null;
  let options = [];
  const answer = [];

  if (question.type === 'choice') {
    options = question.options.map((option, i) => h('button', {
      class: 'btn option', type: 'button', onclick: () => { if (!locked) onSubmit(option); },
    }, h('kbd', {}, String(i + 1)), h('span', {}, rich(option))));
    answer.push(h('div', { class: 'options' }, options));
  } else if (question.type === 'robot') {
    robotBoard = board(question.grid);
    editor = robotEditor(question);
    input = editor.input;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.ctrlKey && !e.repeat) { e.preventDefault(); form.requestSubmit(); }
    });
    answer.push(h('div', { class: 'robot-task' }, editor.el, robotBoard.el));
  } else if (question.set) {
    const setter = clockSetter({ onEnter: () => form.requestSubmit() });
    input = setter.input;
    answer.push(setter.el);
  } else {
    const number = question.type === 'math';
    const digits = number || inDigits(question);
    const short = digits || (question.accept?.[0].length ?? 9) <= 2;
    input = h('input', {
      class: `answer-input${english ? ' run-latin' : ''}${short ? ' is-short' : ''}`,
      type: 'text', dir: digits || english ? 'ltr' : 'rtl', lang: english ? 'en' : 'he',
      inputmode: number ? 'numeric' : 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      maxlength: 60, 'aria-label': 'התשובה שלך',
    });
    if (question.type === 'fill') {
      const [before, after] = question.sentence.split('___');
      answer.push(h('p', { class: `sentence${english ? ' run-latin' : ''}`, dir: english ? 'ltr' : 'rtl' }, before, input, after));
    } else {
      answer.push(input);
      if (inDigits(question)) answer.push(h('p', { class: 'editor-note' }, withKeys(FORMAT[question.unit](question))));
    }
  }

  const speaker = question.type === 'listen' && h('div', { class: 'row' },
    h('button', { class: 'btn', type: 'button', onclick: () => { say(question.say); input.focus(); } }, 'השמע שוב'),
    h('button', { class: 'btn', type: 'button', onclick: () => { say(question.say, { slow: true }); input.focus(); } }, 'השמע לאט'));

  const parts = [h('p', { class: 'prompt' }, rich(question.prompt)), figureView(question.figure), speaker, answer, actions, feedback];
  const { passage } = question;
  const form = h('form', {
    class: `question question-${question.type}${passage ? ' has-passage' : ''}`,
    onsubmit: (e) => { e.preventDefault(); if (!locked && input) onSubmit(input.value); },
  },
  passage ? [
    h('article', { class: 'passage' }, h('h3', {}, passage.title), passage.text.split('\n').map((p) => h('p', {}, rich(p)))),
    h('div', { class: 'question-body' }, parts),
  ] : parts);

  const onKey = (e) => {
    const n = Number(e.key);
    if (question.type === 'choice' && !locked && !e.repeat && n >= 1 && n <= options.length && !options[n - 1].disabled) options[n - 1].click();
  };

  return {
    el: form,
    mounted() {
      document.addEventListener('keydown', onKey);
      this.focus();
      if (question.type === 'listen') say(question.say);
    },
    removed() { document.removeEventListener('keydown', onKey); },
    focus() { (input ?? options.find((o) => !o.disabled))?.focus({ preventScroll: true }); },
    clear() { if (input) { input.value = ''; editor?.refresh(); } },
    selectAll() { input?.select(); },
    lock(on) {
      locked = on;
      form.classList.toggle('is-locked', on);
      if (input) input.readOnly = on;
      submit.disabled = on;
    },
    crossOut(option) {
      const i = question.options.indexOf(option);
      if (i >= 0) options[i].disabled = true;
    },
    walk: (run) => robotBoard?.walk(run),
    message(kind, ...content) {
      feedback.className = `feedback feedback-${kind}`;
      feedback.replaceChildren(...content.flat(Infinity).filter(Boolean));
      feedback.scrollIntoView({ block: 'nearest' });
    },
    /** Ends the question: the submit button gives way to a continue button. */
    done(label = 'המשך') {
      this.lock(true);
      const shown = performance.now();
      const next = h('button', {
        class: 'btn btn-main', type: 'button',
        // A key still held down from submitting must not skip the feedback.
        onclick: () => { if (performance.now() - shown > 300) onNext(); },
        onkeydown: (e) => { if (e.repeat) e.preventDefault(); },
      }, label);
      submit.remove();
      actions.prepend(next);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    },
    addAction(button) { actions.append(button); },
  };
}

export const reward = (subject, { points, ore, fuel }) => (points || ore || fuel ? h('span', { class: 'reward' },
  points ? h('span', {}, `+${points} נקודות`) : null, ore ? h('span', { class: 'reward-ore' }, `+${ore}`, gem(subject)) : null,
  fuel ? h('span', { class: 'reward-ore' }, `+${fuel}`, sprite('fuel')) : null) : null);
