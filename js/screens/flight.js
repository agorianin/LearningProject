// The flight itself: keys, the clock, the instruments beside the field, and the result.
import { Flight, TICK } from '../engine/flight.js';
import { STARS, activeParts, countStars, extraShield, flightsLeft, land, missionStars, missionState, strengthNeeded, takeOff } from '../engine/missions.js';
import { LEVELS } from '../levels.js';
import { h } from '../ui/dom.js';
import { createField } from '../ui/flight-view.js';
import { NO_FUEL, amount, strengthen, wayForward } from '../ui/ship-view.js';
import { play } from '../ui/sound.js';
import { rocket, sprite, star } from '../ui/sprites.js';
import { goals } from './mission.js';

// By place on the keyboard, so it works in Hebrew and in English.
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'fire',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};
const SOUNDS = { shot: play.shot, boom: play.boom, hurt: play.hurt, clink: play.clink, crack: play.clink, repair: play.repair, boss: play.alarm, lit: play.beacon };
const AFTER = { lit: 3.2, beacon: 0.6, lost: 1.6 }; // seconds between the end of the flight and the result

export function flightScreen(ctx, [number]) {
  const { store, subjects } = ctx;
  const n = Number(number);
  const level = LEVELS[n - 1];
  if (!level) return null;
  const { player } = store;
  const home = `#/mission/${n}`;
  if (!['open', 'done'].includes(missionState(player, subjects, n))) return { redirect: '#/missions' };
  if (!flightsLeft(player, subjects)) return { redirect: home };

  const need = strengthNeeded(n);
  const flight = new Flight({ level, number: n, need, parts: activeParts(player, subjects), extraShield: extraShield(player, n) });
  const field = createField(flight, player.parts);
  const held = new Set();
  let state = 'ready'; // 'ready' | 'flying' | 'paused' | 'done'
  let ended = 0; // seconds since the flight was over
  let last = 0;
  let behind = 0;
  let frame = 0;
  let banner = 0;
  let releasing = false; // the fire key is still down from the flight, and must not press a button

  // ---- Instruments ----
  const shieldFill = h('span', { class: 'meter-fill' });
  const shieldText = h('strong', {});
  const shieldMeter = h('div', { class: 'meter meter-shield' }, shieldFill, h('span', { class: 'meter-half' }));
  const roadShip = h('span', { class: 'road-ship' }, rocket(player.parts));
  const bossFill = h('span', { class: 'meter-fill' });
  const bossBox = h('div', { class: 'gauge', hidden: true }, h('h2', {}, level.name), h('div', { class: 'meter meter-boss' }, bossFill));
  const goalItems = goals(n).map(([i, text]) => h('li', { dataset: { goal: i } }, star(false), text));
  const message = h('p', { class: 'flight-message', role: 'status' });
  const cover = h('div', { class: 'flight-cover' });

  function say(text, seconds = 3.5) { message.textContent = text; banner = seconds; }

  function instruments() {
    const { shield } = flight.ship;
    const full = flight.stats.shield;
    shieldFill.style.inlineSize = `${(shield / full) * 100}%`;
    shieldMeter.classList.toggle('is-low', shield * 2 < full);
    shieldText.textContent = `${shield} מתוך ${full}`;
    roadShip.style.setProperty('--at', flight.progress);
    bossBox.hidden = !flight.boss;
    if (flight.boss) bossFill.style.inlineSize = `${Math.max(0, flight.boss.hp / flight.boss.full) * 100}%`;
  }

  function markGoals() {
    goalItems.forEach((item, i) => { if (flight.earned[i] && !item.classList.contains('is-earned')) { item.classList.add('is-earned'); item.firstChild.replaceWith(star(true)); } });
  }

  function onEvents(events) {
    field.react(events);
    const heard = new Set();
    for (const { type, size } of events) {
      if (!heard.has(type)) SOUNDS[type]?.(size);
      heard.add(type);
      if (type === 'boss') say(`${level.name} הגיע! פגע בו והתחמק מהיריות.`, 4);
      if (type === 'beacon') say(flight.strong ? 'הגעת למגדלור! עכשיו ירה ושבור את השריון.' : `הגעת למגדלור! אבל השריון חזק מדי. צריך חללית בחוזק ${need}.`, 60);
      if (type === 'lit') say('המגדלור דולק שוב!', 60);
    }
    events.length = 0;
  }

  // ---- Clock ----
  const direction = (minus, plus) => (held.has(plus) ? 1 : 0) - (held.has(minus) ? 1 : 0);

  function tick(now) {
    if (state !== 'flying') return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    behind += dt;
    while (behind >= TICK) {
      behind -= TICK;
      flight.step({ x: direction('left', 'right'), y: direction('up', 'down'), fire: held.has('fire') });
    }
    onEvents(flight.events);
    field.draw(dt);
    instruments();
    markGoals();
    banner -= dt;
    if (banner <= 0) message.textContent = '';
    if (!flight.over) return;
    if (!ended) settle();
    ended += dt;
    if (ended > AFTER[flight.phase]) showResult();
  }

  function run() {
    state = 'flying';
    cover.hidden = true;
    held.clear();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (state !== 'flying' || flight.over) return;
    state = 'paused';
    cancelAnimationFrame(frame);
    const go = h('button', { class: 'btn btn-main', type: 'button', onclick: run }, 'להמשיך לטוס');
    uncover('הפסקה', h('div', { class: 'row actions' }, go, h('a', { class: 'btn', href: home }, 'לצאת מהטיסה')));
    go.focus({ preventScroll: true });
  }

  function uncover(title, ...inside) {
    releasing = held.has('fire');
    cover.hidden = false;
    cover.replaceChildren(h('div', { class: 'panel summary' }, h('h2', {}, title), ...inside));
  }

  // ---- Start and end ----
  function ready() {
    field.draw(0);
    instruments();
    const go = h('button', { class: 'btn btn-main', type: 'button', onclick: start }, 'להמריא!');
    uncover(level.name,
      h('ul', { class: 'controls' },
        h('li', {}, h('bdi', { dir: 'ltr' }, h('kbd', {}, '←'), h('kbd', {}, '↑'), h('kbd', {}, '↓'), h('kbd', {}, '→')), 'לטוס'),
        h('li', {}, h('kbd', {}, 'רווח'), 'לירות. אפשר להחזיק לחוץ'),
        h('li', {}, h('kbd', {}, 'Esc'), 'הפסקה'),
        h('li', {}, sprite('repair'), 'ערכה שמתקנת את המגן')),
      h('div', { class: 'row actions' }, go, h('a', { class: 'btn', href: home }, 'עוד לא')),
      h('p', { class: 'small' }, 'הטיסה משתמשת בדלק אחד.'));
    go.focus({ preventScroll: true });
  }

  function start() {
    if (state !== 'ready') return;
    if (!store.update((_, p) => takeOff(p, subjects, n))) { ctx.go(home); return; }
    play.launch();
    say(level.name, 2.5);
    run();
  }

  let result = null;
  /** Saves the stars at once, so closing the window during the celebration loses nothing. */
  function settle() { result = store.update((_, p) => land(p, n, flight.earned)); }

  function showResult() {
    state = 'done';
    cancelAnimationFrame(frame);
    message.textContent = '';
    const kept = missionStars(store.player, n);
    const count = countStars(kept);
    const won = flight.earned[STARS.reached];
    const news = result.fresh.filter(Boolean).length;
    const following = n < LEVELS.length && missionState(store.player, subjects, n + 1);
    const fuel = flightsLeft(store.player, subjects);
    if (news) play.win();

    const title = !won ? 'החללית נפגעה' : flight.earned[STARS.core] ? 'המגדלור דולק!' : 'הגעת למגדלור!';
    const extra = extraShield(store.player, n);
    const openNext = following === 'open' || following === 'done';
    // The first button is the one that helps most now.
    const better = strengthen(store.player, subjects, n);
    const buttons = [
      openNext && h('a', { class: 'btn', href: `#/mission/${n + 1}` }, 'למשימה הבאה'),
      better && h('a', { class: 'btn', href: better.href }, better.label),
      fuel > 0 && count < 3 && h('button', { class: 'btn', type: 'button', onclick: ctx.reload }, 'לטוס שוב'),
      h('a', { class: 'btn', href: '#/missions' }, 'למפת המשימות'),
      fuel > 0 && count === 3 && h('button', { class: 'btn', type: 'button', onclick: ctx.reload }, 'לטוס שוב'),
    ].filter(Boolean);
    buttons[0].classList.add('btn-main');
    uncover(title,
      h('div', { class: 'stars stars-big', role: 'img', 'aria-label': `${count} מתוך 3 כוכבים` }, kept.map((got) => star(got))),
      h('ul', { class: 'goals' }, goals(n).map(([i, text]) =>
        h('li', { class: kept[i] ? 'is-earned' : null }, star(kept[i]), text, result.fresh[i] && h('strong', {}, 'חדש!')))),
      !won && h('p', {}, extra > 0 ? `לא נורא! בטיסה הבאה יהיה לך מגן נוסף: ${extra} נקודות מגן.` : 'לא נורא! נסה להתחמק מהסלעים הגדולים ולאסוף ערכות תיקון.'),
      won && !kept[STARS.shield] && h('p', {}, 'לכוכב השני צריך להגיע עם חצי מהמגן. אסוף ערכות תיקון בדרך.'),
      !kept[STARS.core] && wayForward(store.player, subjects, n),
      count === 3 && following === 'exam' && h('p', {}, 'המשימה הבאה תיפתח אחרי עוד מבחן שתעבור.'),
      count === 3 && n === LEVELS.length && h('p', {}, 'הדלקת את כל המגדלורים באזור הזה! משימות חדשות בדרך.'),
      h('p', { class: 'small' }, result.fuel ? 'קיבלת כוכב חדש, ולכן הדלק חזר אליך. ' : '', fuel ? `נשאר דלק ל${fuel > 1 ? '-' : ''}${amount(fuel, 'טיסה אחת', 'טיסות')}.` : NO_FUEL),
      h('div', { class: 'row actions' }, buttons));
    // a moment later, so that fast shooting does not press it
    setTimeout(() => cover.querySelector('.btn-main')?.focus({ preventScroll: true }), 700);
  }

  // ---- Keys ----
  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.type === 'keydown' && (e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && !document.querySelector('dialog[open]')) {
      if (state === 'flying') { e.preventDefault(); pause(); } else if (state === 'paused') { e.preventDefault(); run(); }
      return;
    }
    // A new press means the key was let go while another window had the keyboard.
    if (e.type === 'keydown' && !e.repeat) releasing = false;
    if (releasing && e.code === 'Space') {
      e.preventDefault();
      if (e.type === 'keyup') releasing = false;
      return;
    }
    const key = KEYS[e.code];
    if (!key || state !== 'flying') return;
    e.preventDefault();
    if (e.type === 'keydown') held.add(key); else held.delete(key);
  }
  const onHide = () => { if (document.hidden) pause(); };

  return {
    title: level.name,
    bare: true,
    leaveWarning() {
      if (state !== 'flying' && state !== 'paused') return null;
      if (flight.over) return null;
      pause();
      return { title: 'לצאת באמצע הטיסה?', text: 'הדלק של הטיסה הזאת לא יחזור.', yes: 'לצאת', no: 'להמשיך לטוס' };
    },
    el: h('section', { class: 'flight' },
      h('aside', { class: 'flight-side' },
        h('h1', {}, `משימה ${n}`),
        h('ul', { class: 'goals' }, goalItems)),
      h('div', { class: 'flight-field' }, field.canvas, message, cover),
      h('aside', { class: 'flight-side' },
        h('div', { class: 'gauge' }, h('h2', {}, sprite('shield'), 'מגן'), shieldMeter, shieldText),
        bossBox,
        h('div', { class: 'gauge gauge-road' }, h('h2', {}, 'הדרך למגדלור'), h('div', { class: 'road' }, sprite('star'), roadShip)),
        h('button', { class: 'btn btn-small', type: 'button', onclick: pause }, 'הפסקה'))),
    mounted() {
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', pause);
      document.addEventListener('visibilitychange', onHide);
      ready();
    },
    destroy() {
      state = 'done';
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onHide);
    },
  };
}
