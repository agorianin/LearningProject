import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../js/engine/expr.js';
import { checkRobot, indents, parseProgram, simulate, solve } from '../js/engine/robot.js';
import { answerText, check, instantiate, withPassages } from '../js/engine/questions.js';

test('expressions', () => {
  assert.equal(evaluate('2 + 3 * 4'), 14);
  assert.equal(evaluate('(a + b) * 2 - -1', { a: 1, b: 2 }), 7);
  assert.equal(evaluate('10 - 2 - 3'), 5);
  assert.equal(evaluate('a % 5 == 0', { a: 15 }), true);
  for (const bad of ['a +', '2 2', 'alert(1)', '1/0', 'constructor', '2 ^ 3', '(1']) {
    assert.throws(() => evaluate(bad, {}), bad);
  }
});

test('robot commands: numbers are optional, loops nest', () => {
  assert.equal(parseProgram('ימינה\nלמטה 2').commandCount, 2);
  const { program, commandCount } = parseProgram('חזור 2\nימינה 1\nחזור 2\nלמטה 1\nסוף\nסוף');
  assert.equal(commandCount, 4);
  assert.deepEqual(simulate(['S..', '...', '...', '...', '..D'], program).end, { r: 4, c: 2 });
});

test('robot typing errors name the line and do not count', () => {
  assert.deepEqual(checkRobot('ימינה 1\nימיהנ 2', { grid: ['S.D'], maxCommands: 2 }), {
    status: 'retry', reason: 'command', detail: { line: 2, text: 'ימיהנ 2', reason: 'unknown' },
  });
  assert.equal(parseProgram('חזור 2\nימינה 1').error.reason, 'missing-end');
  assert.equal(parseProgram('סוף').error.reason, 'extra-end');
});

test('robot missions', () => {
  const mission = { grid: ['S#D', '...'], maxCommands: 3 };
  assert.equal(checkRobot('למטה 1\nימינה 2\nלמעלה 1', mission).status, 'correct');
  assert.equal(checkRobot('ימינה 2', mission).reason, 'crash-rock');
  assert.equal(checkRobot('למעלה 1', mission).reason, 'crash-edge');
  assert.equal(checkRobot('למטה 1', mission).reason, 'not-there');
  assert.equal(checkRobot('למטה 1\nימינה 1\nימינה 1\nלמעלה 1', mission).reason, 'too-many');
  assert.equal(checkRobot('חזור 999999\nימינה 0\nסוף', mission).status, 'wrong');
});

test('a huge loop stops instead of freezing', () => {
  const started = Date.now();
  const run = checkRobot('חזור 99999999\nימינה 1\nשמאלה 1\nסוף', { grid: ['S.D'], maxCommands: 9 });
  assert.equal(run.reason, 'crash-too-long');
  checkRobot('חזור 99999999\nחזור 99999999\nימינה 0\nסוף\nסוף', { grid: ['S.D'], maxCommands: 9 });
  assert.ok(Date.now() - started < 500);
});

test('solver finds the fewest commands, or none', () => {
  assert.equal(solve(['S..', '..D']).length, 2);
  assert.deepEqual(solve(['S...D']), ['ימינה 4']);
  assert.equal(solve(['S#D']), null);
});

test('math templates: rules hold and every placeholder is filled', () => {
  const template = {
    type: 'math', prompt: '`{p} : {b}`', vars: [{ name: 'a', min: 1, max: 9 }, { name: 'b', min: 2, max: 9 }],
    derived: [{ name: 'p', expr: 'a * b' }], where: ['a > b'], answer: 'a', hint: '{a}', explain: '{b}',
    figure: { kind: 'program', code: ['ימינה {a}'] },
  };
  for (let i = 0; i < 200; i++) {
    const q = instantiate(template);
    const [, p, b] = q.prompt.match(/(\d+) : (\d+)/).map(Number);
    assert.equal(p / b, q.answer);
    assert.ok(q.answer > b);
    assert.ok(!JSON.stringify(q).includes('{a}'));
  }
  assert.throws(() => instantiate({ ...template, where: ['a > 100'] }));
});

const run = (grid, lines) => simulate(grid, parseProgram(lines).program);

test('robot conditions look one step ahead', () => {
  const steps = ['חזור 4', 'אם פנוי ימינה', 'ימינה 1', 'אחרת', 'למטה 1', 'סוף', 'סוף'];
  assert.equal(parseProgram(steps).commandCount, 4);
  assert.equal(run(['S.#', '..D'], steps.with(0, 'חזור 3')).reached, true); // right, down, right
  assert.equal(run(['S.#', '..D'], steps).crash.reason, 'edge'); // one round too many
  assert.equal(run(['S.#', '..D'], ['חזור 3', 'אם חסום ימינה', 'למטה 1', 'אחרת', 'ימינה 1', 'סוף', 'סוף']).cell, 'D');
  assert.equal(run(['S'], ['אם פנוי ימינה', 'ימינה 1', 'סוף']).crash, null); // the edge counts as blocked
  for (const bad of [['אם ימינה'], ['אם פנוי הצידה'], ['אחרת'], ['חזור 2', 'אחרת', 'סוף']]) assert.ok(parseProgram(bad).error, bad.join());
});

test('robot own commands can be defined once and repeated', () => {
  const stairs = ['פקודה מדרגה', 'ימינה 1', 'למטה 1', 'סוף', 'מדרגה 3'];
  assert.equal(parseProgram(stairs).commandCount, 4);
  assert.equal(run(['S...', '....', '....', '...D'], stairs).reached, true);
  assert.equal(parseProgram(['מדרגה']).error.reason, 'unknown');
  for (const bad of [['פקודה'], ['פקודה ימינה', 'סוף'], ['פקודה א', 'סוף', 'פקודה א', 'סוף'], ['פקודה א', 'א', 'סוף']]) {
    assert.ok(parseProgram(bad).error, bad.join());
  }
});

test('a missing command is judged by where the robot ends', () => {
  const q = { type: 'text', accept: ['למטה 1'], figure: { check: 'missing', grid: ['S.', '.D'], code: ['ימינה 1', '?'] } };
  for (const good of ['למטה 1', 'למטה', 'מטה 1']) assert.equal(check(q, good).status, 'correct', good);
  assert.deepEqual(check(q, 'למטה 2'), { status: 'wrong', reason: 'crash-edge' });
  assert.equal(check(q, 'חזור 2').status, 'wrong');
  assert.equal(check(q, 'קפוץ').reason, 'command');
  assert.equal(check(q, 'lnyv').reason, 'keyboard-he');
});

test('a mission can name its own solution, and passages reach their questions', () => {
  const q = { type: 'robot', grid: ['S..', '...', '..D'], maxCommands: 3, solution: ['חזור 2', 'ימינה 1', 'למטה 1', 'סוף'] };
  assert.equal(check(q, answerText(q)).status, 'correct');
  const ask = { type: 'text', passage: 'a' };
  const lesson = withPassages({ passages: [{ id: 'a', title: 'ת', text: 'סיפור' }], guided: [ask], practice: [{ type: 'text' }], exam: [] });
  assert.equal(lesson.guided[0].passage.text, 'סיפור');
  assert.equal(lesson.practice[0].passage, undefined);
});

test('programs are indented inside blocks', () => {
  assert.deepEqual(indents(['חזור 2', 'אם פנוי ימינה', 'ימינה', 'אחרת', 'למטה', 'סוף', 'סוף', 'ימינה']), [0, 1, 2, 1, 2, 1, 0, 0]);
});
