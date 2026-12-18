import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/engine/progress.js';
import { migrate, newPlayer, newSave, VERSION } from '../js/storage/save.js';
import { Store } from '../js/storage/store.js';
import { KEY, localBackend } from '../js/storage/local-backend.js';
import { UPGRADES } from '../js/upgrades.js';

const index = (n) => Array.from({ length: n }, (_, i) => ({ id: `math-${String(i + 1).padStart(2, '0')}`, order: i + 1 }));
const star = (player, ...orders) => orders.forEach((o) => { player.lessons[`math-${String(o).padStart(2, '0')}`] = { stars: 1 }; });
const take = (player, exam, grade, now = 1) => P.finishExam(player, 'math', exam,
  { grade, correctCount: grade / 10, items: Array(10), answers: [] }, now);

test('levels', () => {
  assert.equal(P.levelFor(0).level, 1);
  assert.equal(P.levelFor(149).level, 1);
  assert.equal(P.levelFor(150).level, 2);
  assert.equal(P.levelFor(450).level, 3);
  assert.equal(P.levelFor(75).share, 0.5);
});

test('lessons open one after the other, and world 2 needs a passed exam', () => {
  const player = newPlayer('p1');
  const list = index(10);
  const state = (o) => P.lessonState(player, 'math', list, list[o - 1]);
  const [exam1, exam2, final] = P.examsFor('math', list);
  assert.deepEqual([state(1), state(2)], ['open', 'locked']);
  star(player, 1);
  assert.deepEqual([state(1), state(2), state(3)], ['done', 'open', 'locked']);
  star(player, 2, 3, 4);
  assert.equal(P.examState(player, 'math', exam1), 'locked');
  star(player, 5);
  assert.equal(P.examState(player, 'math', exam1), 'open');
  assert.equal(state(6), 'locked');
  take(player, exam1, 50);
  assert.equal(state(6), 'locked');
  take(player, exam1, 60);
  assert.equal(state(6), 'open');
  star(player, 6, 7, 8, 9, 10);
  assert.equal(P.examState(player, 'math', final), 'locked');
  take(player, exam2, 100);
  assert.equal(P.examState(player, 'math', final), 'open');
});

test('parent unlock opens everything that has lessons', () => {
  const player = { ...newPlayer('p1'), unlockAll: true };
  const list = index(6);
  assert.equal(P.lessonState(player, 'math', list, list[5]), 'open');
  assert.equal(P.examState(player, 'math', P.examsFor('math', list)[0]), 'open');
  assert.equal(P.examState(player, 'math', P.examsFor('math', [])[0]), 'locked');
});

test('a trial exam on an unfinished world never counts as the real grade', () => {
  const player = newPlayer('p1');
  const [trial] = P.examsFor('math', index(1));
  assert.equal(trial.full, false);
  take(player, trial, 100);
  const [real] = P.examsFor('math', index(5));
  assert.equal(P.bestGrade(player, real.id), null);
  assert.equal(P.bestGrade(player, real.id, { trial: true }), 100);
  assert.equal(P.passed(player, real.id), false);
});

test('exam points are the improvement only', () => {
  const player = newPlayer('p1');
  const [exam] = P.examsFor('math', index(5));
  assert.equal(take(player, exam, 70).points, 70);
  assert.equal(take(player, exam, 50).points, 0);
  assert.equal(take(player, exam, 90).points, 20);
  assert.equal(player.points, 90);
  assert.equal(P.bestGrade(player, exam.id), 90);
  assert.equal(player.exams[exam.id].attempts.length, 3);
});

test('practice keeps the best result', () => {
  const player = newPlayer('p1');
  const session = (stars, firstTry) => ({ stars, firstTry, length: 1, queue: [{ qid: 'a' }] });
  P.finishPractice(player, 'math-01', session(3, 10));
  P.finishPractice(player, 'math-01', session(1, 4));
  const { stars, bestFirstTry, plays } = player.lessons['math-01'];
  assert.deepEqual([stars, bestFirstTry, plays], [3, 10, 2]);
});

test('the mistakes list stays bounded and drops the oldest', () => {
  const player = newPlayer('p1');
  for (let i = 0; i < 230; i++) P.recordMistake(player, { qid: `q${i}`, prompt: '', answer: '' }, i);
  P.recordMistake(player, { qid: 'q229', prompt: '', answer: '' }, 999);
  assert.equal(Object.keys(player.mistakes).length, 200);
  assert.equal(player.mistakes.q0, undefined);
  assert.equal(player.mistakes.q229.count, 2);
});

test('buying spends ore once', () => {
  const player = newPlayer('p1');
  const wings = UPGRADES.find((u) => u.id === 'wings');
  assert.equal(P.buy(player, wings), false);
  player.ore.hebrew = 45;
  assert.equal(P.buy(player, wings), true);
  assert.equal(P.buy(player, wings), false);
  assert.equal(player.ore.hebrew, 25);
});

const memory = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
};

test('progress survives a reload', async () => {
  const storage = memory();
  const a = new Store(localBackend(storage));
  await a.load();
  a.update((_, player) => { player.points = 42; player.nickname = 'טסט'; });
  await a.settled();
  const b = new Store(localBackend(storage));
  await b.load();
  assert.equal(b.player.points, 42);
  assert.equal(b.player.nickname, 'טסט');
});

test('an unreadable save is set aside, never overwritten', async () => {
  const storage = memory({ [KEY]: '{broken' });
  const store = new Store(localBackend(storage));
  const { error } = console;
  console.error = () => {};
  await store.load();
  console.error = error;
  assert.equal(store.problem, 'unreadable');
  store.update(() => {});
  await store.settled();
  assert.equal([...storage.data].find(([k]) => k.includes('/broken-'))[1], '{broken');
});

test('a full disk is reported and the game goes on', async () => {
  const store = new Store({ read: async () => null, write: async () => { throw new Error('full'); }, setAside: async () => {} });
  const { error } = console;
  console.error = () => {};
  store.update((_, player) => { player.points = 5; });
  await store.settled();
  console.error = error;
  assert.equal(store.problem, 'cannot-save');
  assert.equal(store.player.points, 5);
});

test('backup: export and import round trip, junk is refused', async () => {
  const a = new Store(localBackend(memory()));
  a.update((_, player) => { player.points = 7; });
  const b = new Store(localBackend(memory()));
  b.importText(a.exportText());
  assert.equal(b.player.points, 7);
  for (const bad of ['{}', '[]', 'null', '{"version":1,"players":{}}', `{"version":${VERSION + 1},"players":{"p1":{}}}`,
    '{"version":1,"players":{"p1":{"lessons":[]}}}']) {
    assert.throws(() => b.importText(bad), bad);
  }
  assert.equal(b.player.points, 7);
});

test('older saves get missing fields', () => {
  const save = migrate({ version: 1, players: { p1: { points: 3 } } });
  assert.deepEqual(Object.keys(save).sort(), Object.keys(newSave()).sort());
  assert.deepEqual(save.players.p1.upgrades, []);
});
