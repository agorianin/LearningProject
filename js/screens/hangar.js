// Spending ore on the rocket and the base.
import { buy, canAfford } from '../engine/progress.js';
import { h } from '../ui/dom.js';
import { play } from '../ui/sound.js';
import { blockUrl, gem, rocket, sprite } from '../ui/sprites.js';
import { UPGRADES } from '../upgrades.js';

// Rocket parts are drawn in the colours of the subject whose ore they cost.
const PARTS = {
  wings: ['rocket_wing', 'hebrew'],
  engine: ['rocket_engine', 'math'],
  antenna: ['rocket_antenna', 'english'],
  nose: ['rocket_nose', 'science'],
  copilot: ['robot', 'programming'],
};
const picture = ({ id }) => (PARTS[id] ? sprite(PARTS[id][0], { subject: PARTS[id][1] }) : sprite(id));

export function hangarScreen({ store, subjects }) {
  const scene = h('div', { class: 'hangar-scene' });
  const shop = h('div', { class: 'shop' });
  const oreName = (id) => subjects.find((s) => s.id === id).ore;

  function refresh(newest) {
    const { player } = store;
    const has = (u) => player.upgrades.includes(u.id);
    const newRocketPart = UPGRADES.some((u) => u.id === newest && u.place === 'rocket');
    scene.replaceChildren(
      h('div', { class: 'hangar-base' }, UPGRADES.filter((u) => u.place === 'base' && has(u)).map((u) =>
        h('span', { class: `building${u.id === newest ? ' is-new' : ''}`, title: u.name }, sprite(u.id)))),
      h('div', { class: `hangar-rocket${newRocketPart ? ' is-new' : ''}` }, rocket(player.upgrades)),
      h('div', { class: 'hangar-ground', style: { 'background-image': blockUrl('science', { seed: 9 }) } }));

    const item = (u) => {
      const able = canAfford(player, u);
      const cost = Object.entries(u.cost).map(([subject, n]) =>
        h('span', { class: (player.ore[subject] ?? 0) >= n ? 'is-enough' : null, title: oreName(subject) }, String(n), gem(subject)));
      const purchase = () => { if (store.update((_, p) => buy(p, u))) { play.buy(); refresh(u.id); } };
      return h('li', { class: `item${has(u) ? ' is-owned' : ''}` },
        h('span', { class: 'item-picture' }, picture(u)),
        h('span', { class: 'item-name' }, u.name),
        has(u) ? h('span', { class: 'item-owned' }, 'שלך') : [
          h('span', { class: 'cost' }, cost),
          h('button', { class: 'btn btn-small', type: 'button', disabled: !able, onclick: purchase }, able ? 'לבנות' : 'חסרות עפרות'),
        ]);
    };
    const section = (title, place) => [
      h('h2', {}, title), h('ul', { class: 'items' }, UPGRADES.filter((u) => u.place === place).map(item))];
    shop.replaceChildren(...section('החללית', 'rocket'), ...section('הבסיס', 'base'));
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
