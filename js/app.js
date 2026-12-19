// Starts the game and switches between screens according to the address (#/...).
import { loadCatalog, loadLesson } from './content.js';
import { examScreen } from './screens/exam.js';
import { flightScreen } from './screens/flight.js';
import { galaxyScreen } from './screens/galaxy.js';
import { hangarScreen } from './screens/hangar.js';
import { lessonScreen } from './screens/lesson.js';
import { missionScreen } from './screens/mission.js';
import { missionsScreen } from './screens/missions.js';
import { parentScreen } from './screens/parent.js';
import { planetScreen } from './screens/planet.js';
import { practiceScreen } from './screens/practice.js';
import { welcomeScreen } from './screens/welcome.js';
import { localBackend } from './storage/local-backend.js';
import { Store } from './storage/store.js';
import { confirmDialog, h } from './ui/dom.js';
import { createHud } from './ui/hud.js';
import { prepareSpeech } from './ui/speech.js';

const SCREENS = new Map(Object.entries({
  '': galaxyScreen,
  planet: planetScreen,
  lesson: lessonScreen,
  practice: practiceScreen,
  exam: examScreen,
  hangar: hangarScreen,
  missions: missionsScreen,
  mission: missionScreen,
  flight: flightScreen,
  parent: parentScreen,
}));

const app = document.getElementById('app');

function failure(message) {
  return h('section', { class: 'work' }, h('div', { class: 'panel summary' },
    h('h1', {}, 'משהו השתבש'),
    h('p', {}, message),
    h('button', { class: 'btn btn-main', type: 'button', onclick: () => location.reload() }, 'לנסות שוב')));
}

async function start() {
  const store = new Store(localBackend());
  let subjects;
  try {
    [subjects] = await Promise.all([loadCatalog(), store.load(), prepareSpeech()]);
  } catch (error) {
    console.error(error);
    app.replaceChildren(failure('לא הצלחנו לטעון את השיעורים. בדוק את החיבור לאינטרנט.'));
    return;
  }

  const hud = createHud({ store, subjects });
  const main = h('main');
  const back = h('a', { class: 'btn back', hidden: true }, 'חזרה');
  app.replaceChildren(hud.el, hud.warning, back, main);

  let current = null;
  let address = null; // the address of the screen on show
  let turn = 0;

  async function show() {
    const mine = ++turn;
    const [name, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    let next;
    try {
      const build = store.player.nickname || name === 'parent' ? SCREENS.get(name) : welcomeScreen;
      next = (await build?.(ctx, params)) ?? { redirect: '#/' };
    } catch (error) {
      console.error(error);
      next = { title: 'משהו השתבש', el: failure('לא הצלחנו לפתוח את המסך הזה.') };
    }
    if (mine !== turn) return; // the player already moved on
    if (next.redirect) { location.replace(next.redirect); return; }

    document.querySelector('dialog[open]')?.close('no'); // a question about the previous screen
    current?.destroy?.();
    current = next;
    address = location.hash;
    document.title = `${next.title} | כוכבי הלמידה`;
    document.body.dataset.theme = next.theme ?? 'space';
    hud.el.hidden = Boolean(next.bare);
    back.hidden = !next.back;
    back.href = next.back ?? '#/';
    main.replaceChildren(next.el);
    window.scrollTo(0, 0);
    next.mounted?.();
  }

  let leaving = false;
  window.addEventListener('hashchange', async () => {
    const target = location.hash;
    const warning = leaving || target === address ? null : current?.leaveWarning?.();
    leaving = false;
    if (!warning) { show(); return; }
    history.pushState(null, '', address); // stay here until the player decides
    if (document.querySelector('dialog[open]')) return;
    if (await confirmDialog(warning)) { leaving = true; location.hash = target; }
    else main.querySelector('.question :is(input, textarea):enabled')?.focus(); // straight back to typing
  });
  window.addEventListener('beforeunload', (e) => { if (current?.leaveWarning?.()) e.preventDefault(); });

  const ctx = {
    store,
    subjects,
    hud,
    loadLesson,
    go: (hash) => { location.hash = hash; },
    reload: () => show(),
  };
  show();
}

start();
