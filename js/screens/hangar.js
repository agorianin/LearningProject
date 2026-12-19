// Spending ore on the ship's parts and on the base.
import { buy, canAfford } from '../engine/progress.js';
import { activeParts, buildPart, partState, strengthOf } from '../engine/missions.js';
import { h } from '../ui/dom.js';
import { amount } from '../ui/ship-view.js';
import { play } from '../ui/sound.js';
import { blockUrl, gem, rocket, sprite } from '../ui/sprites.js';
import { BUILDINGS, PARTS, PART_COST } from '../upgrades.js';

export function hangarScreen({ store, subjects }) {
  const scene = h('div', { class: 'hangar-scene' });
  const shop = h('div', { class: 'shop' });
  const byId = new Map(subjects.map((s) => [s.id, s]));

  const price = (cost) => h('span', { class: 'cost' }, Object.entries(cost).map(([subject, n]) =>
    h('span', { class: (store.player.ore[subject] ?? 0) >= n ? 'is-enough' : null, title: byId.get(subject).ore }, String(n), gem(subject))));

  function partItem(part) {
    const { player } = store;
    const subject = byId.get(part.subject);
    const { level, allowed, active, max, waiting, ready } = partState(player, subject);
    const build = () => {
      if (!store.update((_, p) => buildPart(p, subject))) return;
      play.buy();
      refresh(part.id);
    };
    let way;
    if (level >= max) way = h('span', { class: 'item-owned' }, 'הדרגה הגבוהה ביותר');
    else if (!waiting) {
      const missing = level + 1 - allowed;
      way = h('p', { class: 'small' }, level > allowed
        ? `יתחיל לעבוד אחרי שיעור ראשון עם 3 כוכבים ב${subject.name}.`
        : `לדרגה ${level + 1} צריך עוד ${amount(missing, 'שיעור אחד', 'שיעורים')} עם 3 כוכבים ב${subject.name}.`);
    } else {
      way = [price({ [subject.id]: PART_COST }),
        h('button', { class: 'btn btn-small', type: 'button', disabled: !ready, dataset: { part: part.id }, onclick: build },
          ready ? (level ? 'לשפר' : 'לבנות') : 'חסרות עפרות')];
    }
    return h('li', { class: `item part${active ? ' is-owned' : ''}` },
      h('span', { class: 'item-picture' }, sprite(part.id === 'copilot' ? 'robot' : `rocket_${part.id}`, { subject: part.subject })),
      h('span', { class: 'item-name' }, part.name, h('span', { class: 'part-gives' }, part.gives)),
      h('span', { class: 'part-level' }, h('span', { class: 'part-bar', style: { '--share': level / max, '--allowed': Math.max(level, allowed) / max } }), `דרגה ${level} מתוך ${max}`),
      way);
  }

  function buildingItem(b) {
    const { player } = store;
    const owned = player.upgrades.includes(b.id);
    const able = canAfford(player, b);
    const purchase = () => { if (store.update((_, p) => buy(p, b))) { play.buy(); refresh(b.id); } };
    return h('li', { class: `item${owned ? ' is-owned' : ''}` },
      h('span', { class: 'item-picture' }, sprite(b.id)),
      h('span', { class: 'item-name' }, b.name),
      owned ? h('span', { class: 'item-owned' }, 'שלך') : [
        price(b.cost),
        h('button', { class: 'btn btn-small', type: 'button', disabled: !able, onclick: purchase }, able ? 'לבנות' : 'חסרות עפרות'),
      ]);
  }

  function refresh(newest) {
    const { player } = store;
    const newPart = PARTS.some((p) => p.id === newest);
    const strength = strengthOf(activeParts(player, subjects));
    scene.replaceChildren(
      h('p', { class: 'hangar-power' }, sprite('power'), 'חוזק החללית: ', h('strong', {}, String(strength))),
      h('div', { class: 'hangar-base' }, BUILDINGS.filter((b) => player.upgrades.includes(b.id)).map((b) =>
        h('span', { class: `building${b.id === newest ? ' is-new' : ''}`, title: b.name }, sprite(b.id)))),
      h('div', { class: `hangar-rocket${newPart ? ' is-new' : ''}` }, rocket(player.parts)),
      h('div', { class: 'hangar-ground', style: { 'background-image': blockUrl('science', { seed: 9 }) } }));
    shop.replaceChildren(
      h('div', { class: 'shop-head' }, h('h2', {}, 'החללית'), h('a', { href: '#/missions' }, 'למשימות החלל')),
      h('p', {}, 'כל שיעור עם 3 כוכבים מאפשר עוד דרגה בחלק של אותו כוכב. כל דרגה מוסיפה חוזק לחללית.'),
      h('ul', { class: 'items' }, PARTS.map(partItem)),
      h('h2', {}, 'הבסיס'),
      h('ul', { class: 'items' }, BUILDINGS.map(buildingItem)));
    // the button that was pressed is gone, so keep the keyboard where it was
    if (newPart) shop.querySelector(`[data-part="${newest}"]:enabled`)?.focus({ preventScroll: true });
  }
  refresh();

  return {
    title: 'האנגר',
    el: h('section', { class: 'hangar' }, scene,
      h('div', { class: 'panel shop-panel' },
        h('h1', {}, 'האנגר'),
        h('p', {}, 'כל כוכב נותן עפרה אחרת. אסוף עפרות בתרגול ובמבחנים, ובנה איתן.'),
        shop)),
  };
}
