// Turns question templates from lesson files into concrete questions, and checks answers.
import { evaluate } from './expr.js';
import { checkNumber, checkText } from './answers.js';
import { checkMissing, checkRobot, solve } from './robot.js';
import { FORMATS, checkTime, settle, timeAnswer } from './time.js';

export const randomInt = (min, max, rng = Math.random) => min + Math.floor(rng() * (max - min + 1));

export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickVars(question, rng) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const vars = {};
    for (const v of question.vars ?? []) {
      vars[v.name] = v.values ? v.values[randomInt(0, v.values.length - 1, rng)] : randomInt(v.min, v.max, rng);
    }
    for (const d of question.derived ?? []) vars[d.name] = evaluate(d.expr, vars);
    if ((question.where ?? []).every((w) => evaluate(w, vars))) return vars;
  }
  throw new Error(`No numbers satisfy the rules of "${question.prompt}"`);
}

function fillIn(value, vars) {
  if (typeof value === 'string') {
    return value.replace(/\{(\w+)(?::(\w+))?\}/g, (whole, name, format) => {
      if (!Object.hasOwn(vars, name) || (format && !Object.hasOwn(FORMATS, format))) return whole;
      return format ? FORMATS[format](vars[name]) : String(vars[name]);
    });
  }
  if (Array.isArray(value)) return value.map((v) => fillIn(v, vars));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillIn(v, vars)]));
  }
  return value;
}

/** Puts each reading passage into the questions that refer to it by id. */
export function withPassages(lesson) {
  if (!lesson.passages) return lesson;
  const attach = (q) => (q.passage ? { ...q, passage: lesson.passages.find((p) => p.id === q.passage) } : q);
  return { ...lesson, guided: lesson.guided.map(attach), practice: lesson.practice.map(attach), exam: lesson.exam.map(attach) };
}

/** Makes a concrete question: random numbers chosen, placeholders replaced, answer computed. */
export function instantiate(question, rng = Math.random) {
  if (question.type !== 'math' && question.type !== 'time') {
    const q = structuredClone(question);
    if (q.type === 'choice') q.options = shuffle(q.options, rng);
    return q;
  }
  const { vars: _v, derived: _d, where: _w, answer, ...rest } = question;
  const vars = pickVars(question, rng);
  const value = evaluate(answer, vars);
  return { ...fillIn(rest, vars), answer: question.type === 'time' ? settle(question.unit, value) : value };
}

export function check(question, raw) {
  switch (question.type) {
    case 'math': return checkNumber(raw, question.answer);
    case 'time': return checkTime(raw, question);
    case 'robot': return checkRobot(raw, question);
    case 'choice': return { status: raw === question.answer ? 'correct' : 'wrong' };
    case 'listen': return checkText(raw, { ...question, lang: 'en', spelling: 'strict' });
    default: return question.figure?.check === 'missing' ? checkMissing(raw, question.figure) : checkText(raw, question);
  }
}

/** The answer as shown to the player. Robot missions return several lines. */
export function answerText(question) {
  if (question.type === 'math') return String(question.answer);
  if (question.type === 'time') return timeAnswer(question);
  if (question.type === 'choice') return question.answer;
  if (question.type === 'robot') return (question.solution ?? solve(question.grid)).join('\n');
  return question.accept[0];
}
