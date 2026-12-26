import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** The styled class names a file writes itself. */
function classesIn(path, styled) {
  const found = [...read(path).matchAll(/class: ?[`'"]([^`'"]*)/g)].flatMap((m) => m[1].replace(/\$\{[^}]*\}?/g, ' ').split(/\s+/));
  return new Set(found.filter((name) => styled.has(name)));
}

// All the styles are in one file, so a screen that reuses the name of a question's part also restyles
// the questions. The mission map once did that to the robot board, and the robot left its board.
test('questions and screens share only the class names that are meant to be shared', () => {
  const styled = new Set([...read('css/game.css').matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
  const shared = new Set(['btn', 'btn-main', 'btn-small', 'row', 'prompt', 'answer-input', 'reward', 'reward-ore']);
  const inQuestions = new Set(['question-view.js', 'figures.js', 'time-figures.js'].flatMap((file) => [...classesIn(`js/ui/${file}`, styled)]));
  assert.ok(inQuestions.has('board') && inQuestions.has('calendar'), 'the class names were not found');
  for (const file of readdirSync(new URL('../js/screens/', import.meta.url))) {
    const clash = [...classesIn(`js/screens/${file}`, styled)].filter((name) => inQuestions.has(name) && !shared.has(name));
    assert.deepEqual(clash, [], `${file} uses names that belong to the questions`);
  }
});
