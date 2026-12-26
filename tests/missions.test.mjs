import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/engine/missions.js';
import * as P from '../js/engine/progress.js';
import { LocalStore, v1Player } from './helpers.mjs';
import { VERSION, migrate, newPlayer } from '../js/storage/save.js';
import { KEY } from '../js/storage/local-backend.js';
import { PARTS, PART_COST } from '../js/upgrades.js';
import { subjects as realSubjects } from '../tools/content.mjs';

const IDS = ['math', 'hebrew', 'english', 'programming', 'science', 'time'];
const catalog = (lessons = 10) => IDS.map((id) => ({
  id, lessons: Array.from({ length: lessons }, (_, i) => ({ id: `${id}-${String(i + 1).padStart(2, '0')}`, order: i + 1 })),
}));
const subjects = catalog();
const [math] = subjects;
const stars = (player, subject, n, count) => subject.lessons.slice(0, count).forEach((l) => { player.lessons[l.id] = { stars: n }; });
const grade = (player, id, value) => { (player.exams[id] ??= { attempts: [] }).attempts.push({ grade: value, full: true }); };

test('strength needed: 5 more for every world exam, nothing extra for a final', () => {
  assert.deepEqual(Array.from({ length: 18 }, (_, i) => M.strengthNeeded(i + 1)), [5, 10, 10, 15, 20, 20, 25, 30, 30, 35, 40, 40, 45, 50, 50, 55, 60, 60]);
});

test('in any order of exams, the finished lessons are enough for the next level', () => {
  // [passed exams, finished lessons] a planet can be in: nothing, world 1, world 2, final
  const steps = [[0, 0], [1, 5], [2, 10], [3, 10]];
  const walk = (planet, exams, lessons) => {
    if (planet === IDS.length) { if (exams) assert.ok(M.strengthNeeded(exams) <= lessons, `${exams} exams, ${lessons} lessons`); return; }
    for (const [e, l] of steps) walk(planet + 1, exams + e, lessons + l);
  };
  walk(0, 0, 0);
});

test('one passed exam opens one level, and the next level needs 3 stars in the one before', () => {
  const player = newPlayer('p1');
  const state = (n) => M.missionState(player, subjects, n);
  assert.deepEqual([state(1), state(2)], ['exam', 'stars']);
  grade(player, 'science-w1', 59);
  assert.equal(state(1), 'exam');
  grade(player, 'science-w1', 60);
  assert.deepEqual([state(1), state(2)], ['open', 'stars']);
  grade(player, 'math-w1', 90);
  assert.equal(state(2), 'stars');
  player.missions[1] = { stars: [true, true, true], flights: 1, misses: 0 };
  assert.deepEqual([state(1), state(2), state(3)], ['done', 'open', 'stars']);
  player.missions[2] = { stars: [true, true, true], flights: 1, misses: 0 };
  assert.equal(state(3), 'exam');
  grade(player, 'math-w1', 100); // the same exam again opens nothing
  assert.equal(state(3), 'exam');
  player.unlockAll = true;
  assert.equal(state(5), 'open');
});

test('a part can have as many levels as its planet has lessons with 3 stars', () => {
  const player = newPlayer('p1');
  player.ore.math = 100;
  assert.equal(M.buildPart(player, math), false);
  stars(player, math, 2, 5);
  assert.equal(M.buildPart(player, math), false);
  stars(player, math, 3, 2);
  assert.equal(M.buildPart(player, math), true);
  assert.equal(M.buildPart(player, math), true);
  assert.equal(M.buildPart(player, math), false);
  assert.equal(player.ore.math, 60);
  stars(player, math, 3, 3);
  player.ore.math = PART_COST - 1;
  assert.equal(M.buildPart(player, math), false);
  assert.equal(M.strengthOf(M.activeParts(player, subjects)), 2);
});

test('a 3-star lesson always pays for its own part level', () => {
  assert.ok(PART_COST <= 9 * 3);
});

test('what is missing: first what can be built, then ore, then more 3-star lessons', () => {
  const player = { ...newPlayer('p1'), ore: { math: 500 } };
  stars(player, math, 3, 3);
  player.parts.math = 1;
  assert.deepEqual(M.strengthGap(player, subjects, 1), { strength: 1, missing: 4, buildable: 2, needOre: 0, lessons: 2 });
  stars(player, math, 3, 8);
  assert.deepEqual(M.strengthGap(player, subjects, 1), { strength: 1, missing: 4, buildable: 4, needOre: 0, lessons: 0 });
  player.ore.math = 45;
  assert.deepEqual(M.strengthGap(player, subjects, 1), { strength: 1, missing: 4, buildable: 2, needOre: 2, lessons: 0 });
  player.parts.math = 5;
  assert.deepEqual(M.strengthGap(player, subjects, 1), { strength: 5, missing: 0, buildable: 0, needOre: 0, lessons: 0 });
});

test('lessons to improve: nearly perfect ones first, then open ones, never locked ones', () => {
  const player = newPlayer('p1');
  stars(player, math, 3, 3);
  player.lessons['math-02'].stars = 1;
  player.lessons['math-03'].stars = 2;
  const ids = M.lessonsToImprove(player, subjects).map(({ lesson }) => lesson.id);
  assert.deepEqual(ids, ['math-03', 'math-02', 'math-04', 'hebrew-01', 'english-01', 'programming-01', 'science-01', 'time-01']);
});

test('fuel: only new stars in a lesson, and no gain from doing badly first', () => {
  const session = (n) => ({ stars: n, firstTry: n * 3, length: 1, queue: [{ qid: 'a' }] });
  const slow = newPlayer('p1');
  const before = slow.fuel;
  assert.deepEqual([1, 1, 2, 1, 3, 3, 2].map((n) => P.finishPractice(slow, 'math-01', session(n))), [1, 0, 1, 0, 1, 0, 0]);
  const quick = newPlayer('p1');
  assert.equal(P.finishPractice(quick, 'math-01', session(3)), 3);
  assert.equal(slow.fuel, quick.fuel);
  assert.equal(quick.fuel, before + 3);
});

test('fuel: only new grade marks in an exam', () => {
  const player = newPlayer('p1');
  const [exam] = P.examsFor('math', math.lessons);
  const start = player.fuel;
  const take = (g) => P.finishExam(player, 'math', exam, { grade: g, correctCount: 0, items: [], answers: [] }).fuel;
  assert.deepEqual([45, 59, 60, 69, 70, 65, 95, 95, 100, 100].map(take), [0, 0, 1, 0, 1, 0, 2, 0, 1, 0]);
  assert.equal(player.fuel, start + 5);
  const trial = { ...exam, id: 'math-trial', full: false };
  assert.equal(P.finishExam(player, 'math', trial, { grade: 100, correctCount: 0, items: [], answers: [] }).fuel, 0);
});

test('a flight costs one fuel, and a new mission star gives it back', () => {
  const player = { ...newPlayer('p1'), fuel: 2 };
  const go = (earned) => { assert.ok(M.takeOff(player, subjects, 1)); return M.land(player, 1, earned); };
  assert.deepEqual(go([true, false, false]), { fresh: [true, false, false], fuel: 1 });
  assert.equal(player.fuel, 2);
  assert.deepEqual(go([true, false, false]), { fresh: [false, false, false], fuel: 0 });
  assert.equal(player.fuel, 1);
  assert.deepEqual(go([true, true, true]).fresh, [false, true, true]);
  assert.deepEqual(M.missionStars(player, 1), [true, true, true]);
  go([false, false, false]);
  assert.deepEqual(M.missionStars(player, 1), [true, true, true], 'stars are never lost');
  assert.equal(player.fuel, 0);
  assert.equal(M.takeOff(player, subjects, 1), false);
  assert.equal(player.missions[1].flights, 4);
});

test('3 failed flights in a row give an extra shield, until the beacon is reached', () => {
  const player = { ...newPlayer('p1'), fuel: 99 };
  const go = (reached) => { M.takeOff(player, subjects, 2); M.land(player, 2, [reached, false, false]); return M.extraShield(player, 2); };
  assert.deepEqual([go(false), go(false), go(false), go(false), go(false), go(false)], [0, 0, 4, 4, 4, 8]);
  assert.equal(go(true), 0);
});

test('free flights come only when nothing is left to improve, and renew every day', () => {
  const player = { ...newPlayer('p1'), fuel: 0 };
  subjects.forEach((s) => stars(player, s, 3, 10));
  const exams = subjects.flatMap((s) => P.examsFor(s.id, s.lessons));
  exams.slice(1).forEach((e) => grade(player, e.id, 60));
  assert.equal(M.flightsLeft(player, subjects, 'a'), 0, 'one exam is still missing');
  grade(player, exams[0].id, 60);
  assert.equal(M.flightsLeft(player, subjects, 'a'), 3);
  for (let i = 0; i < 3; i++) assert.ok(M.takeOff(player, subjects, 1, 'a'));
  assert.equal(M.takeOff(player, subjects, 1, 'a'), false);
  assert.equal(M.flightsLeft(player, subjects, 'b'), 3);
  player.lessons['math-01'].stars = 2;
  assert.equal(M.flightsLeft(player, subjects, 'b'), 0);
});

test('never stuck: without fuel there is always a lesson or an exam that gives some', () => {
  // Plays the worst case: every result gives the smallest step that is possible, and all fuel is burned at once.
  const player = { ...newPlayer('p1'), fuel: 0 };
  let steps = 0;
  while (!M.nothingToImprove(player, subjects)) {
    const [lesson] = M.lessonsToImprove(player, subjects);
    const [exam] = M.openExams(player, subjects);
    assert.ok(lesson || exam, 'nothing to do');
    const gained = lesson
      ? P.finishPractice(player, lesson.lesson.id, { stars: lesson.stars + 1, firstTry: 1, length: 1, queue: [{ qid: 'a' }] })
      : P.finishExam(player, exam.subject.id, exam.exam, { grade: 60, correctCount: 12, items: [], answers: [] }).fuel;
    assert.ok(gained > 0);
    player.fuel = 0;
    steps++;
  }
  assert.equal(steps, 60 * 3 + 18);
  assert.equal(M.flightsLeft(player, subjects), 3);
});

test('a save from version 1 keeps everything, and its parts become level 1', async () => {
  const old = { version: 1, activePlayer: 'p1', players: { p1: v1Player() }, settings: { sound: false }, parent: { pin: '1234' } };
  const { players: { p1 }, settings, parent } = migrate(structuredClone(old));
  for (const field of ['nickname', 'points', 'subjectPoints', 'ore', 'lessons', 'exams', 'mistakes', 'unlockAll', 'createdAt']) {
    assert.deepEqual(p1[field], old.players.p1[field], field);
  }
  assert.deepEqual(p1.upgrades, ['dome', 'flag']);
  assert.deepEqual(p1.parts, { math: 1, hebrew: 1, science: 1 });
  assert.deepEqual([p1.fuel, p1.missions, settings.sound, parent.pin], [4, {}, false, '1234']);
  // math has a 3-star lesson, the other two do not yet
  assert.deepEqual(M.activeParts(p1, subjects), { math: 1, hebrew: 0, english: 0, programming: 0, science: 0, time: 0 });
});

test('the old save is copied before the new format is written, and only once', async () => {
  const text = JSON.stringify({ version: 1, players: { p1: v1Player() } });
  const { storage, open } = LocalStore({ [KEY]: text });
  const store = await open();
  assert.equal(storage.data.get(`${KEY}/version-1`), text);
  store.update((_, p) => { p.points += 1; });
  await store.settled();
  assert.equal(JSON.parse(storage.data.get(KEY)).version, VERSION);
  const again = await open();
  assert.equal(again.problem, null);
  assert.equal(again.player.points, v1Player().points + 1);
  assert.deepEqual(again.player.parts, { math: 1, hebrew: 1, science: 1 });
  assert.equal(storage.data.get(`${KEY}/version-1`), text);
});

test('a backup file from version 1 still loads', async () => {
  const { open } = LocalStore();
  const store = await open();
  store.importText(JSON.stringify({ version: 1, players: { p1: v1Player() } }));
  assert.equal(store.player.points, v1Player().points);
  assert.equal(store.player.fuel, 4);
});

test('there is one part for every real planet', () => {
  assert.deepEqual(PARTS.map((p) => p.subject).sort(), realSubjects().map((s) => s.id).sort());
});
