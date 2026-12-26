// Plays a PracticeSession question by question. Used by guided tries and by practice.
import { h, rich } from './dom.js';
import { play } from './sound.js';
import { hush } from './speech.js';
import { answerView, questionView, retryText, reward, wrongText } from './question-view.js';

const PRAISE = ['מצוין!', 'נכון!', 'כל הכבוד!', 'בול!', 'יפה מאוד!', 'פגעת!'];

/** holder: element to render into. Hooks: onStart(index), onResult(out, item), onFinish(), and for guided
    questions onBack(), when the player goes back from the first one. */
export function playRound({ session, holder, subject, onStart, onResult, onFinish, onBack }) {
  let view = null;

  const close = () => { view?.removed(); hush(); };
  const hintBox = (text) => h('p', { class: 'hint' }, h('strong', {}, 'רמז: '), rich(text));

  function start() {
    close();
    if (session.finished) { onFinish(); return; }
    const { question } = session.current;
    view = questionView({ question, onSubmit: (raw) => answer(raw), onNext: () => { session.next(); start(); } });
    holder.replaceChildren(view.el);
    onStart?.(session.index);
    if (session.guided) {
      view.addAction(h('button', { class: 'btn', type: 'button', onclick: back }, 'הקודם'));
      view.message('hint', hintBox(question.hint));
    }
    view.mounted();
  }

  function back() {
    if (session.index > 0) { session.back(); start(); } else { close(); onBack(); }
  }

  async function answer(raw) {
    const item = session.current;
    const { question } = item;
    const current = view;
    const before = session.stage;
    const out = session.submit(raw);

    if (out.status === 'retry') {
      current.message('retry', h('p', {}, retryText(out)), before !== 'ask' && before !== 'copy' && hintBox(question.hint));
      current.focus();
      return;
    }
    if (out.run) {
      current.lock(true);
      await current.walk(out.run);
      if (!current.el.isConnected) return;
      current.lock(false);
    }
    onResult?.(out, item);

    if (out.status === 'wrong') {
      play.crack();
      if (question.type === 'choice') current.crossOut(raw);
      if (out.stage === 'copy') {
        current.message('answer',
          h('p', {}, h('strong', {}, before === 'copy' ? 'העתק בדיוק את התשובה: ' : 'זאת התשובה: '), answerView(question)),
          h('p', {}, rich(question.explain)),
          before !== 'copy' && h('p', {}, question.type === 'choice' ? 'עכשיו בחר אותה.' : question.set ? 'עכשיו כוון כך את השעון.' : 'עכשיו כתוב אותה בעצמך.'));
        if (question.type !== 'robot') current.clear();
      } else {
        current.message('hint', h('p', {}, wrongText(out)), hintBox(question.hint));
        current.selectAll();
      }
      current.focus();
      return;
    }

    play.dig();
    const copied = before === 'copy';
    current.message('good',
      h('p', { class: 'praise' }, copied ? 'יפה, עכשיו גם אתה יודע.' : PRAISE[Math.floor(Math.random() * PRAISE.length)], reward(subject, out.gained)),
      out.status === 'near' && h('p', {}, 'כותבים את זה כך: ', answerView(question)),
      !copied && h('p', {}, rich(question.explain)));
    current.done();
  }

  start();
  return { close };
}
