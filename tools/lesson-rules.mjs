// Checks that go beyond structure: can every question really be asked and answered?
import { readFileSync } from 'node:fs';
import { normalize } from '../js/engine/answers.js';
import { LESSONS_PER_WORLD } from '../js/engine/progress.js';
import { answerText, check, instantiate, withPassages } from '../js/engine/questions.js';
import { findCell, parseProgram, simulate, solve } from '../js/engine/robot.js';
import { daysIn, inRange, parseClock, parseDate } from '../js/engine/time.js';
import { schemaErrors } from './schema-check.mjs';

const schema = JSON.parse(readFileSync(new URL('../schema/lesson.schema.json', import.meta.url), 'utf8'));
const SAMPLES = 150;

// Math, Latin letters and code must sit inside backticks, or right-to-left text scrambles them.
function textErrors(text) {
  if ((text.match(/`/g) ?? []).length % 2) return ['unbalanced backticks'];
  if ((text.match(/\*\*/g) ?? []).length % 2) return ['unbalanced **'];
  const outside = text.replace(/`[^`]*`/g, ' ').replace(/\{[a-z](:\w+)?\}/g, '1');
  const errors = [];
  if (/[A-Za-z]/.test(outside)) errors.push('Latin letters outside backticks');
  if (/\d\s*[-+×=<>*/]\s*[\d?]|\d\s+:\s+\d/.test(outside)) errors.push('math outside backticks');
  return errors;
}

function gridErrors(grid, { goal }) {
  if (new Set(grid.map((row) => [...row].length)).size > 1) return ['board rows have different lengths'];
  const count = (ch) => [...grid.join('')].filter((c) => c === ch).length;
  const errors = [];
  if (count('S') !== 1) errors.push('board needs exactly one S');
  if (goal && count('D') !== 1) errors.push('board needs exactly one D');
  return errors;
}

function figureErrors(figure, question) {
  if (!figure) return [];
  if (figure.kind === 'steps') return figure.lines.flatMap(textErrors).map((e) => `steps figure: ${e}`);
  if (figure.kind === 'column') return figure.rows.every((r) => /^\d+$/.test(r)) ? [] : ['column figure needs whole numbers'];
  if (figure.kind === 'fraction') {
    const [parts, filled] = [Number(figure.parts), Number(figure.filled)];
    return Number.isInteger(parts) && Number.isInteger(filled) && parts >= 1 && parts <= 12 && filled >= 0 && filled <= parts ? [] : ['fraction figure needs up to 12 parts'];
  }
  if (figure.kind === 'clock') {
    if (figure.labels && figure.labels.length !== figure.times.length) return ['clock figure needs a label for every clock'];
    return figure.times.filter((t) => parseClock(t) === null).map((t) => `clock figure: "${t}" is not a time`);
  }
  if (figure.kind === 'calendar') {
    const [from, to] = [Number(figure.month), Number(figure.month) + (figure.months ?? 1) - 1];
    if (!Number.isInteger(from) || from < 1 || to > 12) return ['calendar figure needs months from 1 to 12'];
    return (figure.marks ?? []).filter(({ date }) => {
      const d = parseDate(date);
      return !d || d.day > daysIn(d.month) || d.month < from || d.month > to;
    }).map(({ date }) => `calendar figure: "${date}" is not on the page`);
  }
  if (figure.kind !== 'program') return [];
  const errors = [];
  if (!figure.grid && !figure.code) return ['program figure needs a grid, code, or both'];
  if (figure.grid) errors.push(...gridErrors(figure.grid, { goal: figure.check === 'missing' }));
  const code = figure.code?.map((l) => (l === '?' ? (figure.check === 'missing' && question.accept?.[0]) || 'ימינה 1' : l));
  if (code && parseProgram(code).error) errors.push('program figure has an invalid command');
  if (figure.check && !errors.length) {
    if (!figure.grid || !figure.code) return ['check needs both grid and code'];
    const answer = question.accept[0];
    const run = simulate(figure.grid, parseProgram(figure.code.map((l) => (l === '?' ? answer : l))).program ?? []);
    if (run.crash) errors.push('the program in the figure crashes');
    else if (figure.check === 'reach' && run.cell !== answer) errors.push(`the robot ends on "${run.cell}", not "${answer}"`);
    else if (figure.check === 'missing' && !run.reached) errors.push(`with "${answer}" the robot does not reach D`);
  }
  return errors;
}

/** What is wrong with one computed answer, or nothing. */
function answerError(q) {
  if (q.type === 'math') return Number.isInteger(q.answer) && q.answer >= 0 ? null : `answer ${q.answer} is not a whole number (${q.prompt})`;
  if (!inRange(q.unit, q.answer)) return `answer ${q.answer} is not a ${q.unit} (${q.prompt})`;
  if ((q.set || q.hours24) && q.unit !== 'clock') return 'set and hours24 are only for clock';
  if (q.set && q.hours24) return 'hands cannot show 24 hours';
  if (q.set && (q.answer % 5 || q.answer % 720 === 0)) return 'set needs an answer in steps of 5 minutes, and not 12:00';
  const words = ` ${q.hint.replace(/[^\d:.\u05d0-\u05ea]+/g, ' ').replace(/[.:]+(?=\s|$)/g, '')} `;
  return words.includes(` ${answerText(q)} `) ? `the hint gives away the answer (${answerText(q)})` : null;
}

function computedErrors(source) {
  const names = [...(source.vars ?? []), ...(source.derived ?? [])].map((v) => v.name);
  if (new Set(names).size !== names.length) return ['a variable name is used twice'];
  for (const v of source.vars ?? []) {
    if (!v.values && !(Number.isInteger(v.min) && Number.isInteger(v.max) && v.min <= v.max)) {
      return [`variable ${v.name} needs values, or min and max`];
    }
  }
  for (let i = 0; i < SAMPLES; i++) {
    const q = instantiate(source);
    const left = JSON.stringify(q).match(/\{[a-z](:\w+)?\}/);
    if (left) return [`unknown placeholder ${left[0]}`];
    const error = answerError(q);
    if (error) return [error];
    if (check(q, answerText(q)).status !== 'correct') return ['its own answer is rejected'];
    const figure = figureErrors(q.figure, q);
    if (figure.length) return figure;
  }
  return [];
}

function questionErrors(q) {
  const errors = [];
  for (const field of ['prompt', 'hint', 'explain']) {
    errors.push(...textErrors(q[field]).map((e) => `${field}: ${e}`));
  }
  if (q.type === 'math' || q.type === 'time') return [...errors, ...computedErrors(q)];
  if (q.type === 'robot') {
    const problems = gridErrors(q.grid, { goal: true });
    if (problems.length) return [...errors, ...problems];
    const solution = solve(q.grid);
    if (!solution) return [...errors, 'the diamond cannot be reached'];
    if (q.solution && solution.length <= q.maxCommands) errors.push('plain moves are enough, so drop the solution or allow fewer commands');
    if (!q.solution && solution.length > q.maxCommands) errors.push(`needs ${solution.length} commands, allows ${q.maxCommands}`);
    if (check(q, answerText(q)).status !== 'correct') errors.push('its own solution is rejected');
    return errors;
  }
  if (q.type === 'choice') {
    if (new Set(q.options).size !== q.options.length) errors.push('an option appears twice');
    if (!q.options.includes(q.answer)) errors.push('the answer is not one of the options');
    return errors;
  }
  errors.push(...figureErrors(q.figure, q));
  for (const a of q.accept) {
    if (check(q, a).status !== 'correct') errors.push(`accepted answer "${a}" is rejected (wrong lang?)`);
  }
  if (q.type === 'fill' && q.sentence.split('___').length !== 2) errors.push('sentence needs ___ exactly once');
  const hint = ` ${normalize(q.hint.replace(/[`*]/g, ''))} `;
  if (normalize(q.accept[0]).length > 1 && hint.includes(` ${normalize(q.accept[0])} `)) errors.push('the hint gives away the answer');
  return errors;
}

/** Text that identifies a question, used to find repeats across a whole subject. */
export const fingerprint = (q) =>
  normalize([q.prompt, q.sentence, q.say].filter(Boolean).join(' '), { caseSensitive: true }) + JSON.stringify(q.figure ?? q.grid ?? '')
  + (q.passage?.id ?? '') + (q.type === 'time' ? JSON.stringify([q.vars, q.derived, q.set]) : ''); // full hours and quarters may share the words

export function lessonErrors(source, { fileName, seen = new Map() } = {}) {
  const errors = schemaErrors(schema, source);
  if (errors.length) return errors;
  const used = new Set(['guided', 'practice', 'exam'].flatMap((part) => source[part]).map((q) => q.passage).filter(Boolean));
  const known = new Set((source.passages ?? []).map((p) => p.id));
  for (const id of used) if (!known.has(id)) errors.push(`unknown passage "${id}"`);
  for (const id of known) if (!used.has(id)) errors.push(`passage "${id}" is never used`);
  for (const p of source.passages ?? []) errors.push(...textErrors(p.text).map((e) => `passage ${p.id}: ${e}`));
  if (errors.length) return errors;
  const lesson = withPassages(source);
  if (fileName && fileName !== `${lesson.id}.json`) errors.push(`id ${lesson.id} does not match the file name`);
  if (!lesson.id.startsWith(`${lesson.subject}-`)) errors.push('id does not start with the subject');
  if (Number(lesson.id.split('-')[1]) !== lesson.order) errors.push('id number does not match order');
  if (lesson.world !== Math.ceil(lesson.order / LESSONS_PER_WORLD)) errors.push('world does not match order');

  const titles = [lesson.title, ...lesson.cards.map((c) => c.title), ...(source.passages ?? []).map((p) => p.title)];
  for (const title of titles.filter((x) => /`|\*\*/.test(x))) errors.push(`titles are shown as plain text, so drop the marks: "${title}"`);

  for (const [i, card] of lesson.cards.entries()) {
    if (!card.example && !card.figure) errors.push(`cards[${i + 1}]: needs an example or a figure`);
    for (const field of ['text', 'example']) {
      errors.push(...textErrors(card[field] ?? '').map((e) => `cards[${i + 1}].${field}: ${e}`));
    }
    errors.push(...figureErrors(card.figure, card).map((e) => `cards[${i + 1}]: ${e}`));
  }
  for (const part of ['guided', 'practice', 'exam']) {
    for (const [i, q] of lesson[part].entries()) {
      const at = `${part}[${i + 1}]`;
      try {
        errors.push(...questionErrors(q).map((e) => `${at}: ${e}`));
      } catch (error) {
        errors.push(`${at}: ${error.message}`);
      }
      const print = fingerprint(q);
      if (seen.has(print)) errors.push(`${at}: repeats ${seen.get(print)}`);
      else seen.set(print, `${lesson.id} ${at}`);
    }
  }
  const answers = {};
  for (const q of [...lesson.guided, ...lesson.practice, ...lesson.exam]) if (q.accept) (answers[q.prompt] ??= []).push(q.accept[0]);
  for (const [prompt, all] of Object.entries(answers)) {
    if (all.length > 2 && new Set(all).size === 1) errors.push(`"${prompt}" is asked ${all.length} times and the answer is always "${all[0]}"`);
  }
  const count = (part, type) => lesson[part].filter((q) => q.type === type).length;
  if (count('practice', 'choice') + count('exam', 'choice') > 2) errors.push('more than 2 choice questions');
  if (count('practice', 'listen') > 4 || count('exam', 'listen') > 2) errors.push('too many listen questions');
  return errors;
}
