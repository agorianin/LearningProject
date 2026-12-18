import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../js/engine/expr.js';
import { checkRobot, parseProgram, simulate, solve } from '../js/engine/robot.js';
import { instantiate } from '../js/engine/questions.js';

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
