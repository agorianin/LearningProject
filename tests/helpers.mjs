// Shared pieces for the tests.
import { localBackend } from '../js/storage/local-backend.js';
import { Store } from '../js/storage/store.js';

export const memory = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
};

/** A browser storage, and a way to open the game on it as often as needed. */
export function LocalStore(initial) {
  const storage = memory(initial);
  return { storage, open: async () => { const store = new Store(localBackend(storage)); await store.load(); return store; } };
}

/** A player as the first published version saved it. */
export const v1Player = () => ({
  id: 'p1', nickname: 'בודק', createdAt: 5, points: 640, subjectPoints: { math: 400, hebrew: 240 }, ore: { math: 12, hebrew: 33 },
  upgrades: ['engine', 'dome', 'wings', 'nose', 'flag'],
  lessons: { 'math-01': { stars: 3, bestFirstTry: 10, plays: 2, lastPlayed: 9, lastIds: ['math-01/p1'] }, 'hebrew-01': { stars: 2, bestFirstTry: 8, plays: 1, lastPlayed: 9, lastIds: [] } },
  exams: { 'math-w1': { attempts: [{ date: 1, grade: 85, correct: 17, total: 20, full: true }] } },
  mistakes: { 'math-01/p2': { lessonId: 'math-01', prompt: 'x', answer: '4', count: 1, last: 3 } }, unlockAll: false,
});
