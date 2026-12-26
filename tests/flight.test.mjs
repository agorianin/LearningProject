import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Flight, H, TICK, W, arrivals, shipStats } from '../js/engine/flight.js';
import { strengthNeeded } from '../js/engine/missions.js';
import { AREAS, LEVELS } from '../js/levels.js';
import { SKILLS, fly, mixes, seeded } from './pilot.mjs';

const idle = { x: 0, y: 0, fire: false };
const flight = (number, parts = {}, more = {}) =>
  new Flight({ level: LEVELS[number - 1], number, need: strengthNeeded(number), parts, rng: seeded(1), ...more });

test('every level has a name, a story and an area, and arrivals stay on the screen', () => {
  for (const [i, level] of LEVELS.entries()) {
    assert.ok(level.name && level.story, `level ${i + 1}`);
    assert.ok(AREAS.some((a) => i + 1 >= a.from && i + 1 <= a.to));
    const list = arrivals(level, seeded(i));
    assert.ok(list.length > 20);
    for (const a of list) assert.ok(a.x >= 0 && a.x <= W && a.t < level.length, `level ${i + 1}: ${JSON.stringify(a)}`);
  }
});

test('every fifth level has a boss', () => {
  LEVELS.forEach((level, i) => assert.equal(Boolean(level.boss), (i + 1) % 5 === 0, level.name));
});

test('each part improves the ship at every level', () => {
  const better = { math: 'speed', hebrew: 'side', english: 'pull' };
  for (let n = 1; n <= 10; n++) {
    for (const [part, stat] of Object.entries(better)) {
      assert.ok(shipStats({ [part]: n })[stat] > shipStats({ [part]: n - 1 })[stat], `${part} ${n}`);
    }
    assert.ok(shipStats({ programming: n }).helperEvery < shipStats({ programming: n - 1 }).helperEvery);
    assert.ok(shipStats({ time: n }).pace < shipStats({ time: n - 1 }).pace);
    assert.ok(shipStats({ english: n }).power > shipStats({ english: n - 1 }).power, 'strength adds firepower');
  }
  assert.ok(shipStats({ science: 10 }).shield > shipStats({ english: 10 }).shield);
});

test('the ship flies where the keys point and stays on the screen', () => {
  const f = flight(1);
  for (let i = 0; i < 600; i++) f.step({ x: 1, y: -1, fire: false });
  assert.ok(f.ship.x <= W && f.ship.x > W - 30 && f.ship.y >= 0 && f.ship.y < 40);
  for (let i = 0; i < 600 && !f.over; i++) f.step({ x: -1, y: 1, fire: false });
  assert.ok(f.over || (f.ship.x < 30 && f.ship.y > H - 40));
});

test('a ship that does nothing loses, and earns no star', () => {
  const f = flight(1);
  while (!f.over) f.step(idle);
  assert.equal(f.phase, 'lost');
  assert.deepEqual(f.earned, [false, false, false]);
});

// The two promises of the missions. The seeds are fixed, so the results never change by themselves.
for (const [i, level] of LEVELS.entries()) {
  const number = i + 1;
  const need = strengthNeeded(number);

  test(`level ${number} (${level.name}): 3 stars are comfortable at strength ${need}, whatever the parts are`, () => {
    for (const [name, parts] of Object.entries(mixes(need))) {
      for (const seed of [1, 2]) assert.deepEqual(fly(number, parts, { seed }).earned, [true, true, true], `${name}, good pilot`);
      const flights = [1, 2, 3, 4, 5, 6].map((seed) => fly(number, parts, { seed, skill: SKILLS.child }));
      const won = flights.filter((f) => f.earned.every(Boolean)).length;
      assert.ok(won >= 2, `${name}: a slow pilot got 3 stars in only ${won} of 6 flights`);
      for (const f of flights) assert.equal(f.earned[2], f.earned[0], `${name}: reaching the beacon with a strong ship gives the core`);
    }
  });

  test(`level ${number}: the third star is impossible below strength ${need}, even for a good pilot`, () => {
    for (const seed of [1, 2, 3]) {
      const { earned } = fly(number, mixes(need - 1).even, { seed });
      assert.deepEqual(earned, [true, true, false]);
    }
  });
}

test('standing still and shooting is not enough, even with a ready ship', () => {
  LEVELS.forEach((_, i) => {
    const parts = mixes(strengthNeeded(i + 1)).even;
    const flights = Array.from({ length: 12 }, (_, seed) => {
      const f = flight(i + 1, parts, { rng: seeded(seed + 1) });
      while (!f.over) f.step({ x: 0, y: 0, fire: true });
      return f;
    });
    const through = flights.filter((f) => f.earned[0]).length;
    assert.ok(through <= 7, `level ${i + 1}: reached the beacon in ${through} of 12 flights without steering`);
  });
});

test('repair crystals fix the shield, but never above the full shield', () => {
  const f = flight(1);
  f.ship.shield = f.stats.shield - 1;
  f.crystals.push({ x: f.ship.x, y: f.ship.y });
  f.step(idle);
  assert.equal(f.ship.shield, f.stats.shield);
  assert.equal(f.crystals.length, 0);
});

test('a flight without any shooting still ends', () => {
  const f = flight(5, {}, { extraShield: 9999 });
  let time = 0;
  while (!f.over && time < 400) { f.step(idle); time += TICK; }
  assert.ok(f.over, `still in phase ${f.phase}`);
  assert.deepEqual(f.earned, [true, true, false]);
});
