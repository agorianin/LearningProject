// Reads lesson files from disk for the command-line tools.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const CONTENT = fileURLToPath(new URL('../content/', import.meta.url));
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const subjects = () => readJson(join(CONTENT, 'subjects.json'));
export const lessonFiles = (subjectId) =>
  readdirSync(join(CONTENT, subjectId)).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
export const readLesson = (subjectId, file) => readJson(join(CONTENT, subjectId, file));

/** The lesson list the game downloads first. It must match the lesson files. */
export const buildIndex = (subjectId) =>
  lessonFiles(subjectId)
    .map((file) => readLesson(subjectId, file))
    .sort((a, b) => a.order - b.order)
    .map(({ id, order, title, topics, difficulty }) => ({ id, order, title, topics, difficulty }));
