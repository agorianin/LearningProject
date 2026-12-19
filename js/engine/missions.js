// Rules that connect learning to the space missions: ship parts, fuel and opening levels.
// Like progress.js, every function works on one player object. `subjects` is the loaded catalog.
import { PART_COST } from '../upgrades.js';
import { examState, examsFor, lessonState, passed, starsFor } from './progress.js';

/** How many lessons with 3 stars every world exam adds to the strength a level asks for.
    Lower this number if a hard lesson keeps the player from moving on. */
export const LESSONS_PER_WORLD_EXAM = 5;
export const FREE_FLIGHTS = 3; // a day, once nothing is left to improve
export const STARS = { reached: 0, shield: 1, core: 2 };

/** Every third exam is a final, which has no new lessons, so every third level asks for nothing extra. */
export const strengthNeeded = (n) => LESSONS_PER_WORLD_EXAM * (n - Math.floor(n / 3));

// ---- Ship ----

export const threeStarLessons = (player, subject) =>
  subject.lessons.filter((l) => starsFor(player, l.id) === 3).length;

/** What one part looks like now: `level` was built, `active` works in flight, `waiting` is allowed by
    lessons with 3 stars but not built yet, and `ready` is how much of that he can pay for. */
export function partState(player, subject) {
  const level = player.parts[subject.id] ?? 0;
  const allowed = threeStarLessons(player, subject);
  const waiting = Math.max(0, allowed - level);
  const ready = Math.min(waiting, Math.floor((player.ore[subject.id] ?? 0) / PART_COST));
  return { level, allowed, active: Math.min(level, allowed), max: subject.lessons.length, waiting, ready };
}

export const activeParts = (player, subjects) =>
  Object.fromEntries(subjects.map((s) => [s.id, partState(player, s).active]));

export const strengthOf = (parts) => Object.values(parts).reduce((sum, n) => sum + n, 0);

export function buildPart(player, subject) {
  if (!partState(player, subject).ready) return false;
  player.ore[subject.id] -= PART_COST;
  player.parts[subject.id] = (player.parts[subject.id] ?? 0) + 1;
  return true;
}

// ---- Levels ----

export const passedExams = (player, subjects) => subjects
  .flatMap((s) => examsFor(s.id, s.lessons))
  .filter((exam) => exam.full && passed(player, exam.id)).length;

export const missionStars = (player, n) => player.missions[n]?.stars ?? [false, false, false];
export const countStars = (stars) => stars.filter(Boolean).length;

/** 'done' | 'open' | 'exam' (one more exam must be passed) | 'stars' (3 stars in the level before are missing) */
export function missionState(player, subjects, n) {
  if (countStars(missionStars(player, n)) === 3) return 'done';
  if (player.unlockAll) return 'open';
  if (n > 1 && countStars(missionStars(player, n - 1)) < 3) return 'stars';
  return passedExams(player, subjects) >= n ? 'open' : 'exam';
}

/** What still separates the ship from the strength a level asks for. */
export function strengthGap(player, subjects, n) {
  const strength = strengthOf(activeParts(player, subjects));
  const missing = Math.max(0, strengthNeeded(n) - strength);
  const total = (field) => subjects.reduce((sum, s) => sum + partState(player, s)[field], 0);
  const buildable = Math.min(missing, total('ready'));
  const lessons = Math.max(0, missing - total('waiting'));
  return { strength, missing, buildable, needOre: missing - buildable - lessons, lessons };
}

/** Lessons that can give a new star now: the ones closest to 3 stars first, then new ones. */
export function lessonsToImprove(player, subjects) {
  return subjects
    .flatMap((subject) => subject.lessons.map((lesson) => ({ subject, lesson, stars: starsFor(player, lesson.id) })))
    .filter(({ subject, lesson, stars }) => stars < 3 && lessonState(player, subject.id, subject.lessons, lesson) !== 'locked')
    .sort((a, b) => b.stars - a.stars);
}

// ---- Fuel (how it is earned is in progress.js) ----

/** True once every lesson has 3 stars and every exam is passed, so no more fuel can be earned by learning. */
export const nothingToImprove = (player, subjects) => subjects.every((s) =>
  s.lessons.every((l) => starsFor(player, l.id) === 3)
  && examsFor(s.id, s.lessons).every((e) => !e.full || passed(player, e.id)));

export const today = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

const freeLeft = (player, subjects, day) => {
  if (!nothingToImprove(player, subjects)) return 0;
  return FREE_FLIGHTS - (player.freeFlights.day === day ? player.freeFlights.used : 0);
};

export const flightsLeft = (player, subjects, day = today()) => player.fuel + Math.max(0, freeLeft(player, subjects, day));

// ---- Flights ----

/** Pays for a flight. Returns false when there is no fuel. Free flights are used first. */
export function takeOff(player, subjects, n, day = today()) {
  if (freeLeft(player, subjects, day) > 0) {
    player.freeFlights = { day, used: (player.freeFlights.day === day ? player.freeFlights.used : 0) + 1 };
  } else if (player.fuel > 0) player.fuel--;
  else return false;
  const record = (player.missions[n] ??= { stars: [false, false, false], flights: 0, misses: 0 });
  record.flights++;
  return true;
}

/** Stores what a flight earned. Stars are kept, and a new star gives the fuel back. */
export function land(player, n, earned) {
  const record = player.missions[n];
  const fresh = earned.map((got, i) => got && !record.stars[i]);
  record.stars = record.stars.map((had, i) => had || earned[i]);
  record.misses = earned[STARS.reached] ? 0 : record.misses + 1;
  const fuel = fresh.some(Boolean) ? 1 : 0;
  player.fuel += fuel;
  return { fresh, fuel };
}

/** Extra shield after every 3 flights in a row that did not reach the beacon. */
export const extraShield = (player, n) => Math.min(12, Math.floor((player.missions[n]?.misses ?? 0) / 3) * 4);

/** Used by the screens to offer the way forward when a level waits for an exam. */
export const openExams = (player, subjects) => subjects.flatMap((subject) =>
  examsFor(subject.id, subject.lessons)
    .filter((exam) => exam.full && examState(player, subject.id, exam) === 'open')
    .map((exam) => ({ subject, exam })));
