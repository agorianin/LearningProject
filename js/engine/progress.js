// Rules for stars, levels, unlocking and buying. Every function works on one player object.
import { WORLD_EXAM_LENGTH, FINAL_EXAM_LENGTH } from './session.js';

export const LESSONS_PER_WORLD = 5;
export const PASS_GRADE = 60;
const MAX_MISTAKES = 200;

// ---- Fuel for the space missions: only improvement gives it ----

const marks = (grade) => (grade >= PASS_GRADE ? Math.floor((grade - PASS_GRADE) / 10) + 1 : 0);
/** One flight for every star that is new in this lesson. */
export const practiceFuel = (before, after) => Math.max(0, after - before);
/** One flight for each of 60, 70, 80, 90 and 100 that is reached for the first time in this exam. */
export const examFuel = (before, after) => Math.max(0, marks(after) - marks(before ?? 0));

export function levelFor(points) {
  let level = 1;
  while (points >= 75 * level * (level + 1)) level++;
  const from = 75 * (level - 1) * level;
  const to = 75 * level * (level + 1);
  return { level, from, to, share: (points - from) / (to - from) };
}

export const worldOf = (lesson) => Math.ceil(lesson.order / LESSONS_PER_WORLD);
export const starsFor = (player, lessonId) => player.lessons[lessonId]?.stars ?? 0;

/** World exams, plus a final after every second world. `index` is the subject's lesson list. */
export function examsFor(subjectId, index) {
  const worlds = Math.max(1, ...index.map(worldOf));
  const exams = [];
  for (let w = 1; w <= worlds; w++) {
    const of = (...ws) => index.filter((l) => ws.includes(worldOf(l))).map((l) => l.id);
    exams.push({
      id: `${subjectId}-w${w}`, kind: 'world', world: w, length: WORLD_EXAM_LENGTH,
      lessonIds: of(w), full: of(w).length === LESSONS_PER_WORLD,
    });
    if (w % 2 === 0) {
      exams.push({
        id: `${subjectId}-f${w / 2}`, kind: 'final', world: w, length: FINAL_EXAM_LENGTH,
        lessonIds: of(w - 1, w), full: of(w - 1, w).length === 2 * LESSONS_PER_WORLD,
      });
    }
  }
  return exams;
}

/** Best grade. Trial exams (taken before the world had all its lessons) are kept apart. */
export function bestGrade(player, examId, { trial = false } = {}) {
  const grades = (player.exams[examId]?.attempts ?? []).filter((a) => a.full !== trial).map((a) => a.grade);
  return grades.length ? Math.max(...grades) : null;
}

export const passed = (player, examId) => (bestGrade(player, examId) ?? -1) >= PASS_GRADE;

export function lessonState(player, subjectId, index, lesson) {
  if (starsFor(player, lesson.id) > 0) return 'done';
  if (player.unlockAll || lesson.order === 1) return 'open';
  const world = worldOf(lesson);
  if (lesson.order === (world - 1) * LESSONS_PER_WORLD + 1) {
    return passed(player, `${subjectId}-w${world - 1}`) ? 'open' : 'locked';
  }
  const previous = index.find((l) => l.order === lesson.order - 1);
  return previous && starsFor(player, previous.id) > 0 ? 'open' : 'locked';
}

export function examState(player, subjectId, exam) {
  if (!exam.lessonIds.length) return 'locked';
  if (passed(player, exam.id)) return 'done';
  if (player.unlockAll) return 'open';
  if (!exam.lessonIds.every((id) => starsFor(player, id) > 0)) return 'locked';
  if (exam.kind === 'world') return 'open';
  return [exam.world - 1, exam.world].every((w) => passed(player, `${subjectId}-w${w}`)) ? 'open' : 'locked';
}

export function earn(player, subjectId, { points = 0, ore = 0, fuel = 0 }) {
  player.fuel += fuel;
  player.points += points;
  player.subjectPoints[subjectId] = (player.subjectPoints[subjectId] ?? 0) + points;
  player.ore[subjectId] = (player.ore[subjectId] ?? 0) + ore;
}

export function recordMistake(player, { qid, lessonId, prompt, answer }, now = Date.now()) {
  const old = player.mistakes[qid];
  player.mistakes[qid] = { lessonId, prompt, answer, count: (old?.count ?? 0) + 1, last: now };
  const ids = Object.keys(player.mistakes);
  if (ids.length > MAX_MISTAKES) {
    delete player.mistakes[ids.reduce((a, b) => (player.mistakes[a].last <= player.mistakes[b].last ? a : b))];
  }
}

/** Stores the result. Returns the fuel it gives, which is only for stars that are new in this lesson. */
export function finishPractice(player, lessonId, session, now = Date.now()) {
  const old = player.lessons[lessonId];
  const fuel = practiceFuel(old?.stars ?? 0, session.stars);
  player.fuel += fuel;
  player.lessons[lessonId] = {
    stars: Math.max(old?.stars ?? 0, session.stars),
    bestFirstTry: Math.max(old?.bestFirstTry ?? 0, session.firstTry),
    plays: (old?.plays ?? 0) + 1,
    lastPlayed: now,
    lastIds: session.queue.slice(0, session.length).map((i) => i.qid),
  };
  return fuel;
}

/** Stores the attempt. Points are the improvement over the best grade so far, so they never drop. */
export function finishExam(player, subjectId, exam, session, now = Date.now()) {
  const record = (player.exams[exam.id] ??= { attempts: [] });
  const before = Math.max(0, ...record.attempts.map((a) => a.grade));
  const best = bestGrade(player, exam.id);
  const { grade, correctCount, items } = session;
  record.attempts.push({ date: now, grade, correct: correctCount, total: items.length, full: exam.full });
  const gained = { points: Math.max(0, grade - before), ore: correctCount * 2, fuel: exam.full ? examFuel(best, grade) : 0 };
  earn(player, subjectId, gained);
  for (const a of session.answers) {
    if (!a.correct) recordMistake(player, { ...a, prompt: describe(a.question), answer: a.expected }, now);
  }
  return gained;
}

/** One line that identifies a question in the mistakes list. */
export const describe = (q) =>
  [q.prompt, q.sentence, q.type === 'listen' ? `\`${q.accept[0]}\`` : ''].filter(Boolean).join(' ');

export const canAfford = (player, building) =>
  Object.entries(building.cost).every(([subject, n]) => (player.ore[subject] ?? 0) >= n);

export function buy(player, building) {
  if (player.upgrades.includes(building.id) || !canAfford(player, building)) return false;
  for (const [subject, n] of Object.entries(building.cost)) player.ore[subject] -= n;
  player.upgrades.push(building.id);
  return true;
}
