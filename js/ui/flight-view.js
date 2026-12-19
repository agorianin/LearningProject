// Draws a flight on a canvas. It only reads the simulation and turns its events into sparks.
import { H, W } from '../engine/flight.js';
import { calmMotion } from './dom.js';
import { beacon, captain, rock, rocket, silhouette, sprite } from './sprites.js';

const PLATES = 12; // pieces of armour around the beacon
const SPARKS = {
  boom: ['#ffd045', '#ff7a2f', '#f5f7ff', '#6f7a9c'],
  hit: ['#f5f7ff', '#ffd045'],
  hurt: ['#37bfe0', '#c4f3ff', '#f5f7ff'],
  crack: ['#b9c2da', '#6f7a9c', '#f5f7ff'],
  clink: ['#f5f7ff'],
  repair: ['#69c45a', '#f5f7ff'],
  lit: ['#ffd045', '#fff6c9', '#ff7a2f'],
};
const COUNT = { boom: 12, hit: 2, hurt: 14, crack: 5, clink: 2, repair: 8, lit: 60 };

/** Each drawing is made once, together with the white copy that is shown when it is hit. */
function makeArt() {
  const pair = (canvas) => ({ canvas, white: silhouette(canvas) });
  const rocks = (r) => Array.from({ length: 8 }, (_, i) => pair(rock(r, i + 1)));
  return {
    pebble: rocks(7), rock: rocks(14),
    scout: pair(sprite('scout')), gunship: pair(sprite('gunship')), mine: pair(sprite('mine')), bolt: pair(captain()),
    repair: sprite('repair'), dark: beacon(), lit: beacon({ lit: true }),
  };
}
let art = null;

export function createField(flight, parts) {
  art ??= makeArt();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'px field';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'החללית שלך טסה בין מטאורים ושודדים');
  const ctx = canvas.getContext('2d');
  const ship = rocket(parts);
  const shipWhite = silhouette(ship);
  const calm = calmMotion();
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: (i * 73) % W, y: (i * 131) % H, depth: 1 + (i % 3) }));
  let sparks = [];
  let clock = 0;
  let shake = 0;
  let flash = 0; // white ship after a hit

  function put(image, x, y) { ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(y - image.height / 2)); }
  function box(color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  /** Sparks for everything that happened since the last picture. */
  function react(events) {
    for (const { type, x, y, size } of events) {
      const colors = SPARKS[type];
      if (!colors) continue;
      const count = Math.round(COUNT[type] * (type === 'boom' ? Math.min(4, size) : 1) * (calm ? 0.4 : 1));
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (20 + Math.random() * 70) * (type === 'lit' ? 2 : 1);
        sparks.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: colors[i % colors.length],
          life: 0.25 + Math.random() * 0.5, size: type === 'boom' || type === 'lit' ? 2 + (i % 3) : 2,
        });
      }
      if (type === 'hurt') { flash = 0.25; shake = 0.25; }
      if (type === 'boom' && size > 2) shake = 0.5;
    }
  }

  function drawSky(dt) {
    ctx.fillStyle = '#1a2550';
    ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      s.y += s.depth * (calm ? 6 : 16) * dt;
      if (s.y > H) { s.y = -2; s.x = (s.x * 7 + 31) % W; }
      box(['#4a5c94', '#8d9ccb', '#f5f7ff'][s.depth - 1], s.x, s.y, s.depth > 2 ? 2 : 1, s.depth > 2 ? 2 : 1);
    }
  }

  function drawFoe(f) {
    const drawing = Array.isArray(art[f.kind]) ? art[f.kind][f.seed] : art[f.kind];
    put(f.hurt > 0 ? drawing.white : drawing.canvas, f.x, f.y);
    if (f.kind === 'mine' && clock % 0.6 < 0.3) box('#ffd045', f.x - 2, f.y - 2, 4, 4);
  }

  function drawBeacon(b) {
    const lit = flight.phase === 'lit';
    if (lit) {
      // two beams that sweep over the whole sky
      for (const side of [0, Math.PI]) {
        const angle = clock * (calm ? 0.2 : 0.9) + side;
        ctx.fillStyle = 'rgba(255, 208, 69, .55)';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y - 19);
        ctx.lineTo(b.x + Math.cos(angle - 0.16) * 420, b.y - 19 + Math.sin(angle - 0.16) * 420);
        ctx.lineTo(b.x + Math.cos(angle + 0.16) * 420, b.y - 19 + Math.sin(angle + 0.16) * 420);
        ctx.fill();
      }
    }
    put(lit ? art.lit : art.dark, b.x, b.y);
    const left = lit ? 0 : Math.ceil((b.armour / b.full) * PLATES);
    for (let i = 0; i < left; i++) {
      const angle = (i / PLATES) * Math.PI * 2 + clock * 0.3;
      const [x, y] = [b.x + Math.cos(angle) * 34 - 5, b.y + Math.sin(angle) * 37 - 5];
      box('#10182b', x - 1, y - 1, 12, 12);
      box(flight.strong ? '#b9c2da' : '#8b4a4a', x, y, 10, 10);
      box('#ffffff66', x, y, 10, 2);
      box('#10182b', x + 4, y + 4, 2, 2);
    }
  }

  function drawShip(dt) {
    const { x, y, safe, shield } = flight.ship;
    flash = Math.max(0, flash - dt);
    if (shield <= 0) return;
    const flicker = clock % 0.12 < 0.06 ? 0 : 2;
    for (const [dx, long] of (parts.math ?? 0) >= 4 ? [[0, 8], [-7, 5], [7, 5]] : [[0, 6]]) {
      box('#ff7a2f', x + dx - 2, y + 15, 4, long + flicker);
      box('#ffd045', x + dx - 1, y + 15, 2, long - 2 + flicker);
    }
    if (flash > 0) put(shipWhite, x, y);
    else if (safe <= 0 || clock % 0.2 < 0.13) put(ship, x, y);
  }

  function draw(dt) {
    clock += dt;
    shake = Math.max(0, shake - dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (shake > 0 && !calm) ctx.translate(Math.round(Math.sin(clock * 90) * 2), Math.round(Math.cos(clock * 70) * 2));
    drawSky(dt);
    if (flight.beacon) drawBeacon(flight.beacon);
    for (const c of flight.crystals) put(art.repair, c.x, c.y + Math.sin(clock * 5) * 1.5);
    for (const s of flight.shots) {
      if (s.kind === 'helper') box('#ff9db0', s.x - 2, s.y - 2, 4, 4);
      else if (s.kind === 'side') box('#ffd045', s.x - 1, s.y - 3, 2, 6);
      else { box('#4fd5e6', s.x - 2, s.y - 4, 4, 9); box('#ffffff', s.x - 1, s.y - 4, 2, 7); }
    }
    flight.foes.forEach(drawFoe);
    drawShip(dt);
    for (const b of flight.bolts) { box('#10182b', b.x - 4, b.y - 4, 8, 8); box('#ff4d67', b.x - 3, b.y - 3, 6, 6); box('#ffffff', b.x - 1, b.y - 1, 2, 2); }
    sparks = sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; box(s.color, s.x, s.y, s.size, s.size); }
  }

  return { canvas, draw, react };
}
