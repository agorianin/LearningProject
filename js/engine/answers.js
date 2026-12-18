// Typed-answer checking: normalising, near misses and wrong-keyboard detection.

const HEBREW = /[\u05d0-\u05ea]/;
const LATIN = /[a-z]/i;

// Strips niqqud, direction marks, quotes and punctuation; collapses spaces.
export function normalize(text, { caseSensitive = false } = {}) {
  const cleaned = String(text)
    .normalize('NFKC')
    .replace(/[\u0591-\u05bd\u05bf-\u05c7\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[-\u05be\u2010-\u2015_]/g, ' ')
    .replace(/["'`\u05f3\u05f4\u2018\u2019\u201c\u201d.,!?:;()[\]{}/\\]/g, '')
    .replace(/([\u05d0-\u05ea])(\d)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  return caseSensitive ? cleaned : cleaned.toLowerCase();
}

export function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

const digitsOf = (s) => s.replace(/\D+/g, ' ').trim();

// One slip in a word of 4+ letters. Digits must always match exactly.
export function isNearMiss(given, accepted) {
  return accepted.length >= 4 && digitsOf(given) === digitsOf(accepted) && editDistance(given, accepted) === 1;
}

// True when the text looks typed with the other keyboard language switched on.
export function wrongKeyboard(raw, lang) {
  const text = String(raw).trim();
  if (text === '') return false;
  if (lang === 'he') return LATIN.test(text) && !HEBREW.test(text);
  // On a Hebrew keyboard some English letters come out as punctuation (Q gives "/", W gives "'").
  if (lang === 'en') return !LATIN.test(text) && (HEBREW.test(text) || /^[/',.;]+$/.test(text));
  return false;
}

/**
 * status: correct | near (accepted, small slip) | wrong | retry (does not count as a try)
 * reason: empty | keyboard-he | keyboard-en | digits | spelling | case
 */
export function checkText(raw, { accept, lang = 'he', spelling = 'lenient', caseSensitive = false }) {
  if (String(raw).trim() === '') return { status: 'retry', reason: 'empty' };
  if (wrongKeyboard(raw, lang)) return { status: 'retry', reason: `keyboard-${lang}` };
  const given = normalize(raw, { caseSensitive });
  if (given === '') {
    // Only punctuation was typed. That is an answer when the question asks for a punctuation mark.
    const marks = accept.filter((a) => normalize(a) === '');
    if (marks.length === 0) return { status: 'retry', reason: 'empty' };
    return { status: marks.includes(String(raw).trim()) ? 'correct' : 'wrong' };
  }
  const accepted = accept.map((a) => normalize(a, { caseSensitive }));
  if (accepted.includes(given)) return { status: 'correct' };
  if (caseSensitive && accepted.some((a) => a.toLowerCase() === given.toLowerCase())) {
    return { status: 'wrong', reason: 'case' };
  }
  if (accepted.some((a) => isNearMiss(given, a))) {
    return spelling === 'strict' ? { status: 'wrong', reason: 'spelling' } : { status: 'near' };
  }
  return { status: 'wrong' };
}

export function checkNumber(raw, expected) {
  const text = String(raw).replace(/[,\s\u200e\u200f]/g, '');
  if (text === '') return { status: 'retry', reason: 'empty' };
  if (!/^-?\d+(\.\d+)?$/.test(text)) return { status: 'retry', reason: 'digits' };
  return { status: Number(text) === expected ? 'correct' : 'wrong' };
}
