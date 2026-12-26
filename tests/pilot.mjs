// An automatic pilot for the flight tests. It sees the world a little late, decides a few times a
// second and sometimes presses the wrong key, so it plays like a person and not like a machine.
import { Flight, H, W } from '../js/engine/flight.js';
import { strengthNeeded } from '../js/engine/missions.js';
import { LEVELS } from '../js/levels.js';

export const SKILLS = {
  good: { every: 8, delay: 8, slip: 0.04, look: 1 },
  child: { every: 22, delay: 22, slip: 0.25, look: 0.5 },
};

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MOVES = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));

/** What the pilot sees: places and speeds only. */
const look = (f) => ({
  ship: { x: f.ship.x, y: f.ship.y },
  dangers: [
    ...f.foes.map((o) => ({ x: o.x, y: o.y, r: o.r * 0.85, vx: o.kind === 'scout' ? Math.cos(o.age * 1.7) * 1.7 * o.swing : o.vx, vy: o.kind === 'gunship' || o === f.boss ? 0 : o.vy })),
    ...f.bolts.map((o) => ({ x: o.x, y: o.y, r: 3, vx: o.vx, vy: o.vy })),
  ],
  targets: f.foes.filter((o) => o.y > -5).map((o) => ({ x: o.x, y: o.y })),
  crystals: f.ship.shield < f.stats.shield ? f.crystals.map(({ x, y }) => ({ x, y })) : [],
  beacon: f.beacon,
  speed: f.stats.speed,
});

function decide(seen, ship, skill) {
  const crystal = seen.crystals.sort((a, b) => Math.hypot(a.x - ship.x, a.y - ship.y) - Math.hypot(b.x - ship.x, b.y - ship.y))[0];
  const target = seen.beacon ?? seen.targets.filter((t) => t.y < ship.y - 20).sort((a, b) => Math.abs(a.x - ship.x) - a.y * 0.4 - (Math.abs(b.x - ship.x) - b.y * 0.4))[0];
  let best = null;
  for (const move of MOVES) {
    const long = Math.hypot(move.x, move.y) || 1;
    let cost = 0;
    let end = ship;
    for (let t = 0.1; t <= skill.look; t += 0.1) {
      const x = Math.min(W - 13, Math.max(13, ship.x + (move.x / long) * seen.speed * Math.min(t, 0.45)));
      const y = Math.min(H - 20, Math.max(24, ship.y + (move.y / long) * seen.speed * Math.min(t, 0.45)));
      end = { x, y };
      for (const d of seen.dangers) {
        const gap = Math.hypot(d.x + d.vx * t - x, d.y + d.vy * t - y) - d.r - 8;
        if (gap < 10) cost += (10 - gap) * (1.6 - t) * 6;
      }
    }
    if (crystal) cost += Math.hypot(crystal.x - end.x, crystal.y - end.y) * 0.5;
    else if (target) cost += Math.abs(target.x - end.x) * 0.35;
    cost += Math.abs(H - 50 - end.y) * (crystal ? 0 : 0.25) + Math.abs(W / 2 - end.x) * 0.05;
    if (!best || cost < best.cost) best = { cost, move };
  }
  return best.move;
}

/** Returns the keys to press now, for every tick of one flight. */
export function createPilot({ skill = SKILLS.good, seed = 1 } = {}) {
  const rng = seeded(seed * 7919);
  const past = [];
  let move = { x: 0, y: 0 };
  let tick = 0;
  return (flight) => {
    past.push(look(flight));
    if (past.length > skill.delay) past.shift();
    if (tick++ % skill.every === 0) move = rng() < skill.slip ? MOVES[Math.floor(rng() * 9)] : decide(past[0], flight.ship, skill);
    return { ...move, fire: true };
  };
}

/** Flies a whole level and returns the finished flight. */
export function fly(number, parts, { skill, seed = 1, extraShield = 0, need = strengthNeeded(number), watch } = {}) {
  const pilot = createPilot({ skill, seed });
  const flight = new Flight({ level: LEVELS[number - 1], number, need, parts, extraShield, rng: seeded(seed) });
  while (!flight.over) {
    if (flight.time > 400) throw new Error(`Level ${number} never ends (phase ${flight.phase})`);
    flight.step(pilot(flight));
    watch?.(flight);
    flight.events.length = 0;
  }
  return flight;
}

/** Different ships with the same strength. */
export function mixes(strength) {
  const ids = ['math', 'hebrew', 'english', 'programming', 'science', 'time'];
  const share = (i) => Math.floor(strength / ids.length) + (i < strength % ids.length ? 1 : 0);
  const even = Object.fromEntries(ids.map((id, i) => [id, share(i)]));
  const onMostly = (first) => {
    const parts = {};
    let left = strength;
    for (const id of [first, ...ids.filter((i) => i !== first)]) { parts[id] = Math.min(10, left); left -= parts[id]; }
    return parts;
  };
  return { even, ...Object.fromEntries(ids.map((id) => [id, onMostly(id)])) };
}
