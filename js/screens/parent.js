// For the parent: grades, weak spots, unlocking, backup. The PIN is a door latch that keeps
// the child out, not real security, because everything is stored in this browser.
import { activeParts, countStars, flightsLeft, missionStars, missionState, strengthNeeded, strengthOf } from '../engine/missions.js';
import { bestGrade, examsFor, levelFor, starsFor } from '../engine/progress.js';
import { LEVELS } from '../levels.js';
import { newPlayer } from '../storage/save.js';
import { confirmDialog, h, rich } from '../ui/dom.js';

const date = (ms) => new Date(ms).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' });
const examName = (e) => (e.kind === 'final' ? 'מבחן מסכם' : `עולם ${e.world}`);
const table = (heads, rows) => h('table', {},
  h('thead', {}, h('tr', {}, heads.map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, rows));

export function parentScreen({ store, subjects }) {
  const panel = h('div', { class: 'panel parent' });

  function pinForm({ title, text, button, onPin }) {
    const error = h('p', { class: 'form-error', role: 'alert' });
    const input = h('input', {
      class: 'answer-input is-short', type: 'password', inputmode: 'numeric', maxlength: 8, dir: 'ltr',
      autocomplete: 'off', 'aria-label': 'קוד הורים',
    });
    const submit = (e) => {
      e.preventDefault();
      error.textContent = onPin(input.value.trim()) ?? '';
      input.select();
    };
    panel.replaceChildren(h('form', { class: 'pin', onsubmit: submit },
      h('h1', {}, title), h('p', {}, text), input, h('button', { class: 'btn btn-main', type: 'submit' }, button), error));
    input.focus();
  }

  const choosePin = (title) => pinForm({
    title,
    text: 'בחר קוד של 4 עד 8 ספרות. הקוד שומר שרק הורה יוכל לפתוח שיעורים ולאפס את המשחק.',
    button: 'שמירת הקוד',
    onPin(pin) {
      if (!/^\d{4,8}$/.test(pin)) return 'הקוד צריך להיות 4 עד 8 ספרות.';
      store.update((save) => { save.parent.pin = pin; });
      dashboard();
      return null;
    },
  });

  function enter() {
    if (!store.save.parent.pin) { choosePin('מסך הורים'); return; }
    pinForm({
      title: 'מסך הורים',
      text: 'הקלד את קוד ההורים.',
      button: 'כניסה',
      onPin(pin) {
        if (pin !== store.save.parent.pin) return 'הקוד לא נכון.';
        dashboard();
        return null;
      },
    });
  }

  function exportBackup() {
    const url = URL.createObjectURL(new Blob([store.exportText()], { type: 'application/json' }));
    h('a', { href: url, download: `learning-planets-${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBackup(event) {
    const [chosen] = event.target.files;
    if (!chosen) return;
    const text = await chosen.text();
    event.target.value = '';
    const ok = await confirmDialog({
      title: 'לטעון את הגיבוי?', text: 'ההתקדמות השמורה עכשיו בדפדפן תוחלף בזאת שבקובץ.', yes: 'לטעון', no: 'ביטול',
    });
    if (!ok) return;
    try {
      store.importText(text);
      dashboard('הגיבוי נטען.');
    } catch (error) {
      console.error(error);
      dashboard('הקובץ הזה אינו גיבוי תקין של המשחק. דבר לא השתנה.');
    }
  }

  async function reset() {
    const ok = await confirmDialog({
      title: 'למחוק את כל ההתקדמות?',
      text: 'הנקודות, הכוכבים, העפרות, הציונים ומשימות החלל יימחקו. אי אפשר לבטל. כדאי להוריד גיבוי קודם.',
      yes: 'למחוק הכול',
      no: 'ביטול',
    });
    if (!ok) return;
    store.update((save, { id, nickname }) => { save.players[id] = { ...newPlayer(id), nickname }; });
    dashboard('ההתקדמות נמחקה.');
  }

  function dashboard(note) {
    const { player } = store;
    const titles = new Map(subjects.flatMap((s) => s.lessons.map((l) => [l.id, l.title])));
    const exams = subjects.flatMap((s) => examsFor(s.id, s.lessons).map((e) => ({ ...e, subject: s })));
    const attempts = exams
      .flatMap((exam) => (player.exams[exam.id]?.attempts ?? []).map((a) => ({ ...a, exam })))
      .sort((a, b) => b.date - a.date)
      .slice(0, 20);
    const mistakes = Object.values(player.mistakes)
      .sort((a, b) => b.count - a.count || b.last - a.last)
      .slice(0, 15);

    const subjectRow = (s) => {
      const done = s.lessons.filter((l) => starsFor(player, l.id) > 0).length;
      const stars = s.lessons.reduce((n, l) => n + starsFor(player, l.id), 0);
      const grades = exams.filter((e) => e.subject.id === s.id).map((e) => {
        const best = bestGrade(player, e.id);
        const trial = bestGrade(player, e.id, { trial: true });
        if (best !== null) return `${examName(e)}: ${best}`;
        return `${examName(e)}: ${trial === null ? 'עדיין אין' : `${trial} (ניסיון)`}`;
      });
      return h('tr', {}, h('th', { scope: 'row' }, s.name),
        h('td', {}, `${done} מתוך ${s.lessons.length}`), h('td', {}, `${stars} מתוך ${s.lessons.length * 3}`),
        h('td', {}, String(player.subjectPoints[s.id] ?? 0)), h('td', {}, grades.join(', ')));
    };

    const MISSION = { done: 'הושלמה', open: 'פתוחה', exam: 'מחכה למבחן', stars: 'מחכה למשימה הקודמת' };
    const missionRow = (level, i) => {
      const n = i + 1;
      return h('tr', {}, h('th', { scope: 'row' }, `${n}. ${level.name}`),
        h('td', {}, MISSION[missionState(player, subjects, n)]), h('td', {}, `${countStars(missionStars(player, n))} מתוך 3`),
        h('td', {}, String(player.missions[n]?.flights ?? 0)), h('td', {}, String(strengthNeeded(n))));
    };

    const nickname = h('input', { class: 'text-input', type: 'text', maxlength: 20, value: player.nickname });
    const saveNickname = (e) => {
      e.preventDefault();
      if (!nickname.value.trim()) return;
      store.update((_, p) => { p.nickname = nickname.value.trim(); });
      dashboard('הכינוי נשמר.');
    };
    const unlock = h('input', {
      type: 'checkbox', checked: player.unlockAll, onchange: () => store.update((_, p) => { p.unlockAll = unlock.checked; }),
    });
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importBackup });
    const small = (label, onclick, extra = '') => h('button', { class: `btn btn-small ${extra}`, type: 'button', onclick }, label);

    panel.replaceChildren(...[
      h('h1', {}, 'מסך הורים'),
      note && h('p', { class: 'note', role: 'status' }, note),
      h('p', {}, `דרגה ${levelFor(player.points).level}, ${player.points} נקודות.`),
      table(['מקצוע', 'שיעורים שהושלמו', 'כוכבים', 'נקודות', 'ציונים'], subjects.map(subjectRow)),

      h('h2', {}, 'מה כדאי לחזק'),
      mistakes.length
        ? table(['שאלה', 'תשובה נכונה', 'שיעור', 'טעויות'], mistakes.map((m) => h('tr', {},
          h('td', {}, rich(m.prompt)), h('td', {}, h('bdi', {}, m.answer.replaceAll('\n', ', '))),
          h('td', {}, titles.get(m.lessonId) ?? m.lessonId), h('td', {}, String(m.count)))))
        : h('p', {}, 'עדיין אין טעויות להציג.'),

      h('h2', {}, 'מבחנים'),
      attempts.length
        ? table(['תאריך', 'מבחן', 'ציון', 'תשובות נכונות'], attempts.map((a) => h('tr', {},
          h('td', {}, date(a.date)), h('td', {}, `${a.exam.subject.name}, ${examName(a.exam)}${a.full ? '' : ' (ניסיון)'}`),
          h('td', {}, String(a.grade)), h('td', {}, `${a.correct} מתוך ${a.total}`))))
        : h('p', {}, 'עדיין לא היו מבחנים.'),

      h('h2', {}, 'משימות החלל'),
      h('p', {}, `חוזק החללית: ${strengthOf(activeParts(player, subjects))}. דלק: ${flightsLeft(player, subjects)}. דלק מקבלים רק על שיפור: כוכב חדש בשיעור, או ציון טוב יותר במבחן.`),
      table(['משימה', 'מצב', 'כוכבים', 'טיסות', 'חוזק לכוכב השלישי'], LEVELS.map(missionRow)),

      h('h2', {}, 'הגדרות'),
      h('form', { class: 'row', onsubmit: saveNickname },
        h('label', {}, 'כינוי ', nickname), h('button', { class: 'btn btn-small', type: 'submit' }, 'שמירה')),
      h('label', { class: 'check' }, unlock, 'לפתוח את כל השיעורים, המבחנים ומשימות החלל'),
      h('div', { class: 'row' },
        small('הורדת גיבוי', exportBackup), small('טעינת גיבוי', () => file.click()), file,
        small('החלפת קוד', () => choosePin('קוד הורים חדש')), small('מחיקת ההתקדמות', reset, 'btn-danger')),
      h('p', { class: 'small' }, 'ההתקדמות נשמרת רק בדפדפן הזה. ניקוי נתוני הגלישה מוחק אותה, ולכן כדאי להוריד גיבוי מדי פעם.'),
    ].filter(Boolean));
  }

  return { title: 'מסך הורים', el: h('section', { class: 'work work-wide' }, panel), mounted: enter };
}
