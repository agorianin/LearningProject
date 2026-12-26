import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ExamSession, PracticeSession, drawExam, drawPractice } from '../js/engine/session.js';
import { answerText } from '../js/engine/questions.js';
import { lessonFiles, readLesson, subjects } from '../tools/content.mjs';

const word = (n) => ({ type: 'text', prompt: `שאלה ${n}`, accept: [`מילה ${n}`], hint: '', explain: '' });
const items = (n) => Array.from({ length: n }, (_, i) => ({ source: word(i), question: word(i), lessonId: 'x', qid: `x/p${i}` }));
const right = (s) => s.submit(answerText(s.current.question));

test('first try 10, after the hint 6, shown 2 and it comes back at the end', () => {
  const s = new PracticeSession(items(3));
  assert.deepEqual(right(s).gained, { points: 10, ore: 3 });
  s.next();
  const miss = s.submit('טעות');
  assert.equal(miss.stage, 'hint');
  assert.equal(miss.firstMiss, true);
  assert.equal(right(s).gained.points, 6);
  s.next();
  s.submit('טעות');
  assert.equal(s.submit('עוד טעות').stage, 'copy');
  assert.equal(s.submit('טעות').stage, 'copy');
  assert.equal(right(s).gained.points, 2);
  s.next();
  assert.equal(s.finished, false);
  assert.equal(s.current.returning, true);
  assert.equal(right(s).gained.points, 2);
  s.next();
  assert.equal(s.finished, true);
  assert.equal(s.points, 20);
  assert.equal(s.firstTry, 1);
});

test('a returning question that is missed again ends the round', () => {
  const s = new PracticeSession(items(1));
  for (let round = 0; round < 2; round++) {
    s.submit('טעות'); s.submit('עוד טעות');
    right(s);
    s.next();
  }
  assert.equal(s.finished, true);
  assert.equal(s.points, 2);
});

test('retries do not use up a try', () => {
  const s = new PracticeSession(items(1));
  assert.equal(s.submit('akuo').stage, 'ask');
  assert.equal(s.submit('').stage, 'ask');
  assert.equal(right(s).gained.points, 10);
});

test('the same wrong answer twice in a row costs only one try', () => {
  const s = new PracticeSession(items(1));
  assert.equal(s.submit('טעות').stage, 'hint');
  const again = s.submit(' טעות ');
  assert.deepEqual([again.status, again.reason, again.stage], ['retry', 'same', 'hint']);
  assert.equal(s.submit('עוד טעות').stage, 'copy');
});

test('stars follow first-try answers', () => {
  const play = (good) => {
    const s = new PracticeSession(items(10));
    while (!s.finished) { if (s.index >= good && s.index < 10) s.submit('טעות'); right(s); s.next(); }
    return s.stars;
  };
  assert.deepEqual([6, 7, 8, 9, 10].map(play), [1, 2, 2, 3, 3]);
});

test('repeating a 3-star lesson earns half', () => {
  const s = new PracticeSession(items(1), { half: true });
  assert.deepEqual(right(s).gained, { points: 5, ore: 2 });
});

test('guided questions: two tries, no points', () => {
  const s = new PracticeSession(items(1), { guided: true });
  assert.equal(s.stage, 'hint');
  assert.equal(s.submit('טעות').stage, 'hint');
  assert.equal(s.submit('עוד טעות').stage, 'copy');
  assert.deepEqual(right(s).gained, { points: 0, ore: 0 });
  s.next();
  assert.equal(s.finished, true);
});

test('guided questions: going back asks the question before again', () => {
  const s = new PracticeSession(items(3), { guided: true });
  assert.throws(() => s.back());
  const first = s.current.question;
  right(s); s.next();
  s.submit('טעות'); s.submit('עוד טעות');
  s.back();
  assert.deepEqual([s.index, s.stage, s.results.length], [0, 'hint', 0]);
  assert.equal(s.current.question, first);
  while (!s.finished) { right(s); s.next(); }
  assert.equal(s.results.length, 3);
  const scored = new PracticeSession(items(2));
  right(scored); scored.next();
  assert.throws(() => scored.back(), 'a scored question cannot be repeated for more points');
});

test('exam: one try, grade out of 100, skipping counts as wrong', () => {
  const s = new ExamSession(items(3));
  assert.equal(s.submit('akuo').status, 'retry');
  s.submit('מילה 0'); s.submit('טעות'); s.submit(null);
  assert.equal(s.finished, true);
  assert.equal(s.grade, 33);
  assert.equal(s.answers[2].expected, 'מילה 2');
});

const lessons = subjects().flatMap(({ id }) => lessonFiles(id).map((f) => readLesson(id, f)));

test('real lessons: a round is 10 different questions, and unseen ones come first', () => {
  for (const lesson of lessons) {
    for (let i = 0; i < 40; i++) {
      const first = drawPractice(lesson);
      assert.equal(first.length, 10);
      assert.equal(new Set(first.map((x) => x.qid)).size, 10);
      const lastIds = first.map((x) => x.qid);
      const second = new Set(drawPractice(lesson, { lastIds }).map((x) => x.qid));
      const unseen = lesson.practice.map((_, n) => `${lesson.id}/p${n + 1}`).filter((q) => !lastIds.includes(q));
      assert.ok(unseen.every((q) => second.has(q)));
      assert.equal(drawPractice(lesson, { speech: false }).filter((x) => x.question.type === 'listen').length, 0);
      assert.equal(drawPractice(lesson, { speech: false }).length, 10);
    }
  }
});

test('real lessons: the shown answer is always accepted, in practice and in exams', () => {
  for (const lesson of lessons) {
    for (let i = 0; i < 30; i++) {
      const s = new PracticeSession(drawPractice(lesson));
      while (!s.finished) { assert.equal(right(s).status, 'correct'); s.next(); }
      const exam = new ExamSession(drawExam([lesson]));
      while (!exam.finished) exam.submit(answerText(exam.current.question));
      assert.equal(exam.grade, 100);
    }
  }
});

test('exams draw evenly from the lessons', () => {
  const five = Array.from({ length: 5 }, (_, i) => ({ ...lessons[0], id: `math-0${i + 1}` }));
  const drawn = drawExam(five);
  assert.equal(drawn.length, 20);
  for (const l of five) assert.equal(drawn.filter((x) => x.lessonId === l.id).length, 4);
});
