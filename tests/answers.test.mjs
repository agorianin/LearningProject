import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNumber, checkText, normalize, wrongKeyboard } from '../js/engine/answers.js';

const he = (accept, extra) => ({ accept, lang: 'he', ...extra });
const status = (raw, q) => checkText(raw, q).status;

test('ignores spaces, niqqud, punctuation and quote styles', () => {
  assert.equal(normalize('  שָׁלוֹם,   עולם! '), 'שלום עולם');
  assert.equal(normalize('צה"ל'), normalize('צה״ל'));
  assert.equal(normalize('בית־ספר'), 'בית ספר');
  assert.equal(normalize('ימינה2'), 'ימינה 2');
});

test('accepts listed answers and rejects others', () => {
  assert.equal(status('אחת', he(['אחת'], { spelling: 'strict' })), 'correct');
  assert.equal(status('אחד', he(['אחת'], { spelling: 'strict' })), 'wrong');
  assert.equal(status('אור השמש', he(['אור', 'אור השמש'])), 'correct');
});

test('a small slip passes only when spelling is lenient', () => {
  assert.equal(status('שולחאן', he(['שולחן'])), 'near');
  assert.deepEqual(checkText('שולחאן', he(['שולחן'], { spelling: 'strict' })), { status: 'wrong', reason: 'spelling' });
  assert.equal(status('כן', he(['לא'])), 'wrong');
});

test('a wrong digit is never treated as a small slip', () => {
  assert.equal(status('ימינה 3', he(['ימינה 2'])), 'wrong');
  assert.equal(status('ימינה', he(['ימינה 2'])), 'wrong');
  assert.equal(status('ימינ 2', he(['ימינה 2'])), 'near');
});

test('wrong keyboard language is a retry, not a mistake', () => {
  assert.deepEqual(checkText('akuo', he(['שלום'])), { status: 'retry', reason: 'keyboard-he' });
  assert.deepEqual(checkText('ש', { accept: ['a'], lang: 'en' }), { status: 'retry', reason: 'keyboard-en' });
  assert.equal(wrongKeyboard('/', 'en'), true, 'Q on a Hebrew keyboard');
  assert.equal(wrongKeyboard('שלום', 'he'), false);
});

test('letter case matters only when asked for', () => {
  assert.equal(status('A', { accept: ['a'], lang: 'en' }), 'correct');
  assert.deepEqual(checkText('A', { accept: ['a'], lang: 'en', caseSensitive: true }), { status: 'wrong', reason: 'case' });
});

test('empty answers do not use up a try', () => {
  assert.equal(status('   ', he(['חי'])), 'retry');
  assert.equal(status('...', he(['חי'])), 'retry');
  assert.equal(checkNumber('', 5).status, 'retry');
});

test('numbers', () => {
  assert.equal(checkNumber(' 1,000 ', 1000).status, 'correct');
  assert.equal(checkNumber('07', 7).status, 'correct');
  assert.equal(checkNumber('8', 7).status, 'wrong');
  assert.deepEqual(checkNumber('שבע', 7), { status: 'retry', reason: 'digits' });
});

test('a punctuation mark can be the answer', () => {
  const q = { accept: ['סימן שאלה', '?'] };
  assert.equal(checkText('?', q).status, 'correct');
  assert.equal(checkText('סימן שאלה', q).status, 'correct');
  assert.equal(checkText('!', q).status, 'wrong');
  assert.equal(checkText('?', { accept: ['כן'] }).status, 'retry');
});
