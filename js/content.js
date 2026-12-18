// Downloads lesson files. Paths are relative, so the game works under any folder or address.
import { withPassages } from './engine/questions.js';

const ROOT = new URL('../content/', import.meta.url);

async function getJson(path) {
  const response = await fetch(new URL(path, ROOT));
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

export async function loadCatalog() {
  const subjects = await getJson('subjects.json');
  const lists = await Promise.all(subjects.map((s) => getJson(`${s.id}/index.json`)));
  return subjects.map((s, i) => ({ ...s, lessons: lists[i] }));
}

const cache = new Map();
export function loadLesson(id) {
  if (!cache.has(id)) {
    const request = getJson(`${id.split('-')[0]}/${id}.json`).then(withPassages);
    cache.set(id, request);
    request.catch(() => cache.delete(id));
  }
  return cache.get(id);
}
