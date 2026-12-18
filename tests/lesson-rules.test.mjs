import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonErrors } from '../tools/lesson-rules.mjs';
import { readLesson } from '../tools/content.mjs';

const math = () => readLesson('math', 'math-01.json');
const hebrew = () => readLesson('hebrew', 'hebrew-01.json');
const robots = () => readLesson('programming', 'programming-01.json');
const english = () => readLesson('english', 'english-01.json');

// Breaks a good lesson in one way and expects the checker to name the problem.
const broken = (name, lesson, change, expected) => test(`catches: ${name}`, () => {
  const copy = lesson();
  assert.deepEqual(lessonErrors(copy), []);
  change(copy);
  const errors = lessonErrors(copy);
  assert.ok(errors.some((e) => expected.test(e)), `expected ${expected}, got: ${errors.join(' | ') || 'no errors'}`);
});

broken('missing question', math, (l) => l.practice.pop(), /practice: needs at least 14/);
broken('missing field', math, (l) => delete l.practice[0].hint, /"hint" is missing/);
broken('unknown field', math, (l) => { l.practice[0].points = 5; }, /unknown field "points"/);
broken('unknown question type', math, (l) => { l.practice[0].type = 'essay'; }, /unknown type "essay"/);
broken('wrong world', math, (l) => { l.world = 2; }, /world does not match/);
broken('repeated question', math, (l) => { l.exam[0] = structuredClone(l.practice[0]); }, /repeats math-01 practice\[1\]/);
broken('fractional answer', math, (l) => { l.practice[0].answer = 'a / 2 + 1 / 3'; }, /not a whole number/);
broken('negative answer', math, (l) => { l.practice[0].answer = '0 - a'; }, /not a whole number/);
broken('unknown variable', math, (l) => { l.practice[0].answer = 'z * 2'; }, /Unknown variable "z"/);
broken('unfilled placeholder', math, (l) => { l.practice[0].explain = 'תשובה {z}'; }, /unknown placeholder \{z\}/);
broken('math outside backticks', math, (l) => { l.practice[0].hint = 'חשב 3 × 4 בראש'; }, /math outside backticks/);
broken('English outside backticks', english, (l) => { l.practice[0].hint = 'כמו dog'; }, /Latin letters outside/);
broken('hint gives the answer', hebrew, (l) => { l.practice[0].hint = 'התשובה היא ילדים'; }, /gives away/);
broken('answer in the wrong language', hebrew, (l) => { l.practice[0].accept = ['boys']; }, /is rejected/);
broken('sentence without a blank', hebrew, (l) => { l.guided[1].sentence = 'אין כאן מקום ריק'; }, /___ exactly once/);
broken('unreachable diamond', robots, (l) => { l.practice[0].grid = ['D.#.S']; }, /cannot be reached/);
broken('too few commands allowed', robots, (l) => { l.practice[10].maxCommands = 2; }, /needs 3 commands/);
broken('uneven board', robots, (l) => { l.practice[7].grid = ['S..', '...D']; }, /different lengths/);
broken('wrong robot destination', robots, (l) => { l.practice[4].accept = ['ד']; }, /ends on "ב"/);
broken('wrong missing command', robots, (l) => { l.practice[8].accept = ['למטה 1']; }, /does not reach D/);
broken('choice answer not an option', robots, (l) => { l.practice[6].answer = 'לישון'; }, /not one of the options/);
broken('card without example', math, (l) => delete l.cards[0].example, /needs an example/);
broken('unknown passage', hebrew, (l) => { l.practice[0].passage = 'a'; }, /unknown passage "a"/);
broken('unused passage', hebrew, (l) => { l.passages = [{ id: 'a', title: 'סיפור', text: 'א'.repeat(80) }]; }, /never used/);
broken('robot solution that fails', robots, (l) => { l.practice[11].maxCommands = 2; l.practice[11].solution = ['חזור 2', 'ימינה 1', 'סוף']; }, /own solution is rejected/);
broken('needless robot solution', robots, (l) => { l.practice[11].solution = ['ימינה 1', 'למעלה 2', 'שמאלה 1']; }, /plain moves are enough/);
broken('bad fraction picture', math, (l) => { l.practice[0].figure = { kind: 'fraction', parts: '4', filled: '5' }; }, /fraction figure/);
broken('math inside a steps picture', math, (l) => { l.practice[0].figure = { kind: 'steps', lines: ['קופסה = 3 - 1'] }; }, /steps figure: math outside/);
broken('marks in a title', english, (l) => { l.title = 'האות `A`'; }, /titles are shown as plain text/);
broken('an answer that is always the same', hebrew, (l) => { for (const q of l.practice.slice(0, 3)) Object.assign(q, { type: 'text', prompt: 'לאיזו אות?', accept: ['א'] }); }, /always "א"/);
