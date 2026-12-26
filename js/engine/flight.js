// One flight as a plain simulation: no drawing, no keys, no storage. step() moves everything by
// one tick, and `events` tells the screen what happened so it can add sounds and sparks.
import { strengthOf } from './missions.js';

export const W = 320;
export const H = 270;
export const TICK = 1 / 60;

const SHIP_R = 8;
const BOSS_TIME = 75; // seconds until a boss that was not beaten gives up and flies away
const BEACON_Y = 72;
const ARMOUR = 18;

/** A shot of a ship with this strength. Foes of a level get tougher by the same rule. */
export const damageFor = (strength) => 1 + strength / 10;

export function shipStats(parts, extraShield = 0) {
  const level = (subject) => parts[subject] ?? 0;
  const strength = strengthOf(parts);
  const power = damageFor(strength);
  return {
    strength,
    power,
    shield: 5 + Math.floor(strength / 5) + Math.ceil(level('science') * 0.5) + extraShield,
    speed: Math.min(200, 105 + 6 * level('math')),
    side: level('hebrew') ? power * (0.1 + 0.1 * level('hebrew')) : 0,
    pull: Math.min(170, 24 + 10 * level('english')),
    pace: 1 - 0.02 * level('time'), // everything that is not the player's moves at this pace
    helperEvery: level('programming') ? Math.max(0.4, 2.5 - 0.19 * level('programming')) : Infinity,
  };
}

// hp is in shots of a ship that has exactly the strength the level asks for.
const FOES = {
  pebble: { r: 7, hp: 1, hit: 1, speed: [42, 70] },
  rock: { r: 14, hp: 3, hit: 2, speed: [26, 40] },
  scout: { r: 9, hp: 2, hit: 1, speed: [52, 52] },
  gunship: { r: 11, hp: 5, hit: 1, speed: [45, 45] },
  mine: { r: 8, hp: 2, hit: 2, speed: [26, 34] },
  bolt: { r: 26, hp: 60, hit: 2, speed: [30, 30] },
};

// This share of the falling rocks comes from the side, straight at the ship. Without them a ship
// that stands still and keeps shooting would be safe, because everything else falls into its shots.
const AIMED = 0.6;
const AIMED_FROM = 120; // and from at least this far to the side

const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;

/** Turns the waves of a level into a list of arrivals. Places are random, so no two flights are the same. */
export function arrivals(level, rng) {
  const list = [];
  const place = (margin = 22) => margin + rng() * (W - 2 * margin);
  for (const wave of level.waves) {
    if (wave.type === 'rain') {
      for (let t = wave.from; t < wave.to; t += wave.every) {
        list.push({ t: t + rng() * wave.every * 0.5, kind: wave.kind, x: place(), aimed: wave.kind !== 'mine' && rng() < AIMED });
      }
      continue;
    }
    for (const at of wave.at) {
      if (wave.type === 'wall') {
        const gap = place(60);
        for (let x = 10; x < W; x += 22) if (Math.abs(x - gap) > 42) list.push({ t: at, kind: 'pebble', x, vy: 44 });
      } else if (wave.type === 'scouts') {
        const x = place(80);
        const swing = (rng() < 0.5 ? -1 : 1) * (40 + rng() * 25);
        for (let i = 0; i < wave.count; i++) list.push({ t: at + i * 0.5, kind: 'scout', x, swing });
      } else if (wave.type === 'guns') {
        for (let i = 0; i < wave.count; i++) list.push({ t: at + i, kind: 'gunship', x: (W * (i + 1)) / (wave.count + 1), y: 38 + i * 20 });
      } else list.push({ t: at, kind: 'repair', x: place() });
    }
  }
  return list.sort((a, b) => a.t - b.t);
}

export class Flight {
  #arrivals;
  #tough;
  #rush;
  #wait = { shot: 0, helper: 1, gift: 12 };

  constructor({ level, number, need, parts, extraShield = 0, rng = Math.random }) {
    this.level = level;
    this.stats = shipStats(parts, extraShield);
    this.strong = this.stats.strength >= need;
    this.rng = rng;
    this.#tough = damageFor(need);
    this.#rush = 1 + number * 0.015; // speed of everything that comes down
    this.#arrivals = arrivals(level, rng);
    this.time = 0;
    this.phase = 'fly'; // 'fly' | 'boss' | 'beacon' | 'lit' | 'lost'
    this.phaseTime = 0;
    this.ship = { x: W / 2, y: H - 40, vx: 0, vy: 0, shield: this.stats.shield, safe: 2 };
    this.shots = [];
    this.bolts = [];
    this.foes = [];
    this.crystals = [];
    this.boss = null;
    this.beacon = null;
    this.events = [];
    this.earned = [false, false, false]; // reached, half of the shield, core
    this.over = false;
  }

  /** How far the beacon is, from 0 to 1. */
  get progress() { return Math.min(1, this.time / this.level.length); }

  step(input) {
    if (this.over) return;
    this.time += TICK;
    this.phaseTime += TICK;
    this.#arrive();
    this.#moveShip(input);
    this.#shoot(input);
    this.#moveFoes();
    this.#moveShots();
    this.#moveCrystals();
    this.#touch();
    this.#advance();
  }

  #event(type, at, size = 1) { this.events.push({ type, x: at.x, y: at.y, size }); }
  #phase(name) { this.phase = name; this.phaseTime = 0; }

  #arrive() {
    while (this.phase === 'fly' && this.#arrivals.length && this.#arrivals[0].t <= this.time) {
      const a = this.#arrivals.shift();
      if (a.kind === 'repair') this.crystals.push({ x: a.x, y: -8 });
      else this.#add(a);
    }
  }

  #add({ kind, x, y, vx = 0, vy, swing = 0, stay, aimed = false }) {
    const { r, hp, hit, speed } = FOES[kind];
    const foe = {
      kind, r, hit, vx, swing,
      x, x0: x, y: -r, stay: stay ?? y,
      vy: (vy ?? speed[0] + this.rng() * (speed[1] - speed[0])) * this.#rush,
      hp: hp * this.#tough, full: hp * this.#tough,
      age: 0, wait: 1.4, hurt: 0, seed: Math.floor(this.rng() * 8),
    };
    if (aimed) {
      const { ship } = this;
      const side = ship.x < W / 2 ? 1 : -1;
      if (Math.abs(foe.x - ship.x) < AIMED_FROM) foe.x = Math.min(W - r, Math.max(r, ship.x + side * (AIMED_FROM + this.rng() * 40)));
      foe.vx = ((ship.x - foe.x) * foe.vy) / (ship.y + r);
    }
    this.foes.push(foe);
    return foe;
  }

  #moveShip({ x = 0, y = 0 }) {
    const { ship, stats } = this;
    const length = Math.hypot(x, y) || 1;
    ship.vx += ((x / length) * stats.speed - ship.vx) * 0.3;
    ship.vy += ((y / length) * stats.speed - ship.vy) * 0.3;
    ship.x = Math.min(W - 13, Math.max(13, ship.x + ship.vx * TICK));
    ship.y = Math.min(H - 20, Math.max(24, ship.y + ship.vy * TICK));
    ship.safe = Math.max(0, ship.safe - TICK);
  }

  #shoot({ fire }) {
    const { ship, stats } = this;
    const wait = this.#wait;
    wait.shot -= TICK;
    if (fire && wait.shot <= 0) {
      wait.shot = 0.2;
      this.shots.push({ x: ship.x, y: ship.y - 16, vx: 0, vy: -270, power: stats.power, kind: 'main' });
      if (stats.side) {
        for (const side of [-1, 1]) this.shots.push({ x: ship.x + side * 10, y: ship.y - 4, vx: side * 14, vy: -270, power: stats.side, kind: 'side' });
      }
      this.#event('shot', ship);
    }
    wait.helper -= TICK;
    if (wait.helper <= 0) {
      const target = this.#nearest();
      if (!target) return;
      wait.helper = stats.helperEvery;
      const [dx, dy] = [target.x - ship.x, target.y - ship.y];
      const d = Math.hypot(dx, dy) || 1;
      this.shots.push({ x: ship.x, y: ship.y - 8, vx: (dx / d) * 230, vy: (dy / d) * 230, power: stats.power * 0.8, kind: 'helper' });
    }
  }

  #nearest() {
    const { ship } = this;
    if (this.stats.helperEvery === Infinity) return null;
    if (this.phase === 'beacon') return this.beacon.y >= BEACON_Y ? this.beacon : null;
    let best = null;
    for (const f of this.foes) {
      if (f.y < 0 || f.y > ship.y + 20) continue;
      const d = (f.x - ship.x) ** 2 + (f.y - ship.y) ** 2;
      if (!best || d < best.d) best = { x: f.x, y: f.y, d };
    }
    return best;
  }

  /** The step of time for foes. A space clock makes it shorter. */
  get #slowTick() { return TICK * this.stats.pace; }

  #moveFoes() {
    const { ship } = this;
    const tick = this.#slowTick;
    for (const f of this.foes) {
      f.age += tick;
      f.hurt = Math.max(0, f.hurt - TICK);
      if (f === this.boss) { this.#moveBoss(f); continue; }
      if (f.kind === 'gunship') { this.#moveGunship(f); continue; }
      f.y += f.vy * tick;
      if (f.kind === 'scout') f.x = f.x0 + Math.sin(f.age * 1.7) * f.swing;
      else if (f.kind === 'mine') f.x += Math.sign(ship.x - f.x) * 11 * tick;
      else {
        f.x += f.vx * tick;
        if (f.x < f.r || f.x > W - f.r) f.vx = Math.abs(f.vx) * (f.x < f.r ? 1 : -1);
      }
    }
    this.foes = this.foes.filter((f) => f.y < H + f.r && f.y > -80);
  }

  #moveGunship(f) {
    const tick = this.#slowTick;
    if (f.age > 15) f.y -= f.vy * tick;
    else if (f.y < f.stay) f.y += f.vy * tick;
    else {
      f.x = Math.min(W - 16, Math.max(16, f.x + Math.sin(f.age * 0.9 + f.seed) * 26 * tick));
      f.wait -= tick;
      if (f.wait <= 0) { f.wait = 2.4; this.#aim(f, 78); }
    }
  }

  #moveBoss(f) {
    const { ship } = this;
    if (this.phaseTime > BOSS_TIME) { f.y -= 60 * TICK; return; }
    if (f.y < 46) { f.y += f.vy * TICK; return; }
    const angry = f.hp < f.full / 2;
    f.x = W / 2 + Math.sin(f.age * (angry ? 0.65 : 0.45)) * 85;
    f.wait -= this.#slowTick;
    if (f.wait > 0) return;
    f.turn = ((f.turn ?? -1) + 1) % 4;
    f.wait = angry ? 1.5 : 1.9;
    if (f.turn === 3) {
      for (const side of [-1, 1]) this.#add({ kind: 'scout', x: f.x + side * 30, swing: side * 30 });
    } else if (f.turn === 1) {
      for (const side of [-24, 24]) this.#aim({ x: f.x + side, y: f.y + 14 }, 85);
    } else {
      const fan = angry ? 5 : 3;
      for (let i = 0; i < fan; i++) {
        const angle = (i - (fan - 1) / 2) * 0.36 + (ship.x - f.x) / 600;
        this.bolts.push({ x: f.x, y: f.y + 20, vx: Math.sin(angle) * 76, vy: Math.cos(angle) * 76 });
      }
      this.#event('bolt', f);
    }
  }

  #aim(from, speed) {
    const { ship } = this;
    const [dx, dy] = [ship.x - from.x, Math.max(30, ship.y - from.y)];
    const d = Math.hypot(dx, dy);
    this.bolts.push({ x: from.x, y: from.y + 8, vx: (dx / d) * speed, vy: (dy / d) * speed });
    this.#event('bolt', from);
  }

  #moveShots() {
    const fly = (tick) => (s) => { s.x += s.vx * tick; s.y += s.vy * tick; };
    const inside = (s) => s.x > -8 && s.x < W + 8 && s.y > -8 && s.y < H + 8;
    this.shots.forEach(fly(TICK));
    this.bolts.forEach(fly(this.#slowTick));
    this.shots = this.shots.filter(inside);
    this.bolts = this.bolts.filter(inside);
  }

  #moveCrystals() {
    const { ship, stats } = this;
    for (const c of this.crystals) {
      const d = Math.hypot(ship.x - c.x, ship.y - c.y) || 1;
      if (d < stats.pull) { c.x += ((ship.x - c.x) / d) * 150 * TICK; c.y += ((ship.y - c.y) / d) * 150 * TICK; } else c.y += 34 * TICK;
      if (d < 16) {
        c.taken = true;
        ship.shield = Math.min(stats.shield, ship.shield + 2);
        this.#event('repair', c);
      }
    }
    this.crystals = this.crystals.filter((c) => !c.taken && c.y < H + 8);
  }

  #touch() {
    const { ship, beacon } = this;
    for (const s of this.shots) {
      const foe = this.foes.find((f) => f.y > -f.r && near(s, f, f.r + 3));
      if (foe) {
        s.gone = true;
        foe.hp -= s.power;
        foe.hurt = 0.1;
        if (foe.hp <= 0) this.#destroy(foe); else this.#event('hit', s);
      } else if (this.phase === 'beacon' && near(s, beacon, 30)) {
        s.gone = true;
        if (this.strong) { beacon.armour -= s.power; this.#event('crack', s); } else this.#event('clink', s);
      }
    }
    this.shots = this.shots.filter((s) => !s.gone);
    this.foes = this.foes.filter((f) => f.hp > 0);

    if (ship.safe > 0) return;
    const foe = this.foes.find((f) => near(f, ship, f.r * 0.85 + SHIP_R));
    const bolt = foe ? null : this.bolts.find((b) => near(b, ship, SHIP_R + 3));
    if (!foe && !bolt) return;
    if (bolt) this.bolts = this.bolts.filter((b) => b !== bolt);
    else if (foe !== this.boss) { foe.hp = 0; this.#destroy(foe, { quiet: true }); this.foes = this.foes.filter((f) => f !== foe); }
    ship.shield = Math.max(0, ship.shield - (foe?.hit ?? 1));
    ship.safe = 1.4;
    this.#event('hurt', ship);
  }

  #destroy(foe, { quiet = false } = {}) {
    if (foe.gone) return;
    foe.gone = true;
    this.#event('boom', foe, foe.r / 8);
    if (quiet) return;
    if (foe.kind === 'rock') {
      for (const side of [-1, 1]) {
        const piece = this.#add({ kind: 'pebble', x: foe.x + side * 6, vx: side * (16 + this.rng() * 14), vy: 44 });
        piece.y = foe.y;
      }
    }
    const gift = { gunship: 1, scout: 0.07, rock: 0.1 }[foe.kind] ?? 0;
    if (this.rng() < gift) this.crystals.push({ x: foe.x, y: foe.y });
  }

  #advance() {
    const { ship, beacon, boss } = this;
    if (ship.shield <= 0) {
      this.#event('boom', ship, 3);
      this.#phase('lost');
      this.over = true;
    } else if (this.phase === 'fly' && this.time >= this.level.length) {
      if (this.level.boss) {
        this.#phase('boss');
        this.boss = this.#add({ kind: this.level.boss, x: W / 2 });
        this.#event('boss', this.boss);
      } else this.#reachBeacon();
    } else if (this.phase === 'boss') {
      const wait = this.#wait;
      wait.gift -= TICK;
      if (wait.gift <= 0) { wait.gift = 12; this.crystals.push({ x: 30 + this.rng() * (W - 60), y: -8 }); }
      if (!this.foes.includes(boss)) { this.boss = null; this.#reachBeacon(); }
    } else if (this.phase === 'beacon') {
      if (beacon.y < BEACON_Y) beacon.y = Math.min(BEACON_Y, beacon.y + 70 * TICK);
      if (beacon.armour <= 0) {
        this.earned[2] = true;
        this.#event('lit', beacon);
        this.#phase('lit');
        this.over = true;
      } else if (this.phaseTime > (this.strong ? 45 : 9)) this.over = true;
    }
  }

  /** Nothing can hurt the ship from here on, so the first two stars are decided now. */
  #reachBeacon() {
    for (const f of this.foes) this.#event('boom', f, 0.6);
    this.foes = [];
    this.bolts = [];
    this.earned[0] = true;
    this.earned[1] = this.ship.shield * 2 >= this.stats.shield;
    const armour = ARMOUR * this.#tough;
    this.beacon = { x: W / 2, y: -40, armour, full: armour };
    this.#phase('beacon');
    this.#event('beacon', this.beacon);
  }
}
