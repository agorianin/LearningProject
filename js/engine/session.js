// Practice and exam runs as plain state machines, with no DOM and no storage.
import { answerText, check, instantiate, shuffle } from './questions.js';

export const PRACTICE_LENGTH = 10;
export const WORLD_EXAM_LENGTH = 20;
export const FINAL_EXAM_LENGTH = 25;
export const POINTS = { first: 10, hint: 6, shown: 2, returned: 2 };
export const ORE = { first: 3, hint: 2, shown: 1, returned: 1 };

const looksLike = (q) => [q.prompt, q.sentence, q.say, JSON.stringify(q.figure ?? q.grid ?? '')].join('|');

// Instantiates every item, re-rolling numbers that would repeat an earlier question.
function makeItems(sources, rng) {
  const used = new Set();
  return sources.map(({ source, lessonId, qid }) => {
    let question = instantiate(source, rng);
    for (let i = 0; i < 30 && used.has(looksLike(question)); i++) question = instantiate(source, rng);
    used.add(looksLike(question));
    return { source, lessonId, qid, question };
  });
}

const usable = (speech) => (item) => speech || item.source.type !== 'listen';

/** 10 questions out of the pool. Ones missing from the last round come first; order stays easy to hard. */
export function drawPractice(lesson, { lastIds = [], speech = true, rng = Math.random } = {}) {
  const pool = lesson.practice
    .map((source, i) => ({ source, lessonId: lesson.id, qid: `${lesson.id}/p${i + 1}`, i }))
    .filter(usable(speech));
  const chosen = shuffle(pool, rng)
    .sort((a, b) => lastIds.includes(a.qid) - lastIds.includes(b.qid))
    .slice(0, PRACTICE_LENGTH)
    .sort((a, b) => a.i - b.i);
  return makeItems(chosen, rng);
}

export function drawGuided(lesson, { speech = true, rng = Math.random } = {}) {
  const all = lesson.guided.map((source, i) => ({ source, lessonId: lesson.id, qid: `${lesson.id}/g${i + 1}` }));
  return makeItems(all.filter(usable(speech)), rng);
}

/** Takes exam-only questions evenly from all lessons, then mixes them. */
export function drawExam(lessons, { length = WORLD_EXAM_LENGTH, speech = true, rng = Math.random } = {}) {
  const pools = lessons.map((lesson) => shuffle(
    lesson.exam
      .map((source, i) => ({ source, lessonId: lesson.id, qid: `${lesson.id}/e${i + 1}` }))
      .filter(usable(speech)), rng));
  const chosen = [];
  while (chosen.length < length && pools.some((p) => p.length)) {
    for (const pool of pools) if (pool.length && chosen.length < length) chosen.push(pool.pop());
  }
  return makeItems(shuffle(chosen, rng), rng);
}

/**
 * Stages of a question: ask -> hint -> copy -> done.
 * Results: first | hint | shown for the original questions, returned | missed for the second round.
 */
export class PracticeSession {
  constructor(items, { half = false, guided = false, rng = Math.random } = {}) {
    this.queue = items.map((item) => ({ ...item, returning: false }));
    this.length = items.length;
    this.half = half;
    this.guided = guided;
    this.rng = rng;
    this.index = 0;
    this.results = [];
    this.points = 0;
    this.ore = 0;
    this.#begin();
  }

  #begin() {
    this.stage = this.finished ? 'done' : this.guided ? 'hint' : 'ask';
    this.hadMiss = false;
    this.lastWrong = null;
  }

  /** Back to the question before, to be answered again. Only guided questions, which give no points, can do this. */
  back() {
    if (!this.guided || this.index === 0) throw new Error('There is no question to go back to');
    this.index--;
    this.results.length = this.index;
    this.#begin();
  }

  get finished() { return this.index >= this.queue.length; }
  get current() { return this.queue[this.index]; }
  get firstTry() { return this.results.slice(0, this.length).filter((r) => r === 'first').length; }

  get stars() {
    const share = this.length ? this.firstTry / this.length : 0;
    return share >= 0.9 ? 3 : share >= 0.7 ? 2 : 1;
  }

  /** Returns the check result plus { stage, gained, firstMiss }. */
  submit(raw) {
    if (this.stage === 'done') throw new Error('This question is already finished');
    const { question, returning } = this.current;
    // Sending the same wrong answer again, such as a double Enter, does not use up a try.
    const same = this.stage === 'hint' && String(raw).trim() === this.lastWrong;
    const result = same ? { status: 'retry', reason: 'same' } : check(question, raw);
    const out = { ...result, gained: { points: 0, ore: 0 }, firstMiss: false };
    if (result.status === 'retry') return { ...out, stage: this.stage };
    if (result.status === 'wrong') this.lastWrong = String(raw).trim();

    if (result.status === 'correct' || result.status === 'near') {
      const outcome = this.stage === 'copy' ? (returning ? 'missed' : 'shown')
        : returning ? 'returned'
          : this.hadMiss || this.guided ? 'hint' : 'first';
      out.gained = this.#finish(outcome);
    } else if (this.stage === 'ask') {
      this.stage = 'hint';
      out.firstMiss = !returning;
      this.hadMiss = true;
    } else if (this.stage === 'hint') {
      // A guided question starts at the hint stage, so it gets one extra try before the answer.
      if (this.guided && !this.hadMiss) this.hadMiss = true;
      else this.stage = 'copy';
    }
    return { ...out, stage: this.stage };
  }

  #finish(outcome) {
    this.stage = 'done';
    this.results[this.index] = outcome;
    if (outcome === 'shown' && !this.guided) {
      const { source, lessonId, qid } = this.current;
      this.queue.push({ source, lessonId, qid, question: instantiate(source, this.rng), returning: true });
    }
    if (this.guided) return { points: 0, ore: 0 };
    const scale = (n) => (this.half ? Math.ceil(n / 2) : n);
    const gained = { points: scale(POINTS[outcome] ?? 0), ore: scale(ORE[outcome] ?? 0) };
    this.points += gained.points;
    this.ore += gained.ore;
    return gained;
  }

  next() {
    if (this.stage !== 'done') throw new Error('Finish the question first');
    this.index++;
    this.#begin();
  }
}

export class ExamSession {
  constructor(items) {
    this.items = items;
    this.index = 0;
    this.answers = [];
  }

  get finished() { return this.index >= this.items.length; }
  get current() { return this.items[this.index]; }

  /** One try per question. Pass null for "I don't know". A retry result does not use up the try. */
  submit(raw) {
    const { question } = this.current;
    const result = raw === null ? { status: 'wrong', reason: 'skipped' } : check(question, raw);
    if (result.status === 'retry') return result;
    this.answers.push({
      ...this.current,
      given: raw,
      correct: result.status !== 'wrong',
      expected: answerText(question),
    });
    this.index++;
    return { status: 'recorded' };
  }

  get correctCount() { return this.answers.filter((a) => a.correct).length; }
  get grade() { return this.items.length ? Math.round((100 * this.correctCount) / this.items.length) : 0; }
}
