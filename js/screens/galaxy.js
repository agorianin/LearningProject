// The map: five planets and the player's rocket.
import { starsFor } from '../engine/progress.js';
import { h } from '../ui/dom.js';
import { planet, rocket, star } from '../ui/sprites.js';

export function galaxyScreen({ store, subjects }) {
  const { player } = store;
  return {
    title: 'מפת הגלקסיה',
    el: h('section', { class: 'galaxy' },
      h('h1', { class: 'galaxy-title' }, `לאן טסים היום, ${player.nickname}?`),
      h('div', { class: 'galaxy-ship' }, rocket(player.upgrades, { flame: true })),
      h('ul', { class: 'planets' }, subjects.map((s, i) => {
        const earned = s.lessons.reduce((sum, l) => sum + starsFor(player, l.id), 0);
        return h('li', { class: `planet-spot spot-${i + 1}` },
          h('a', { class: 'planet-link', href: `#/planet/${s.id}` },
            planet(s.id),
            h('span', { class: 'planet-name' }, s.name),
            h('span', { class: 'planet-stars' }, star(earned > 0), `${earned} מתוך ${s.lessons.length * 3}`)));
      }))),
  };
}
