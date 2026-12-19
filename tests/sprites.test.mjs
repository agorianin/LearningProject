import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, THEMES } from '../js/ui/sprites.js';
import { BUILDINGS, PARTS } from '../js/upgrades.js';
import { subjects } from '../tools/content.mjs';

test('every pixel map has rows of equal width and known colours', () => {
  for (const [name, rows] of Object.entries(MAPS)) {
    for (const [i, row] of rows.entries()) assert.equal(row.length, rows[0].length, `${name} row ${i + 1}: ${row}`);
    assert.match(rows.join(''), /^[.owgdvVrRyYknNlLabc]+$/, name);
  }
});

test('every subject has a theme and an ore drawing', () => {
  for (const { id } of subjects()) {
    assert.ok(THEMES[id], id);
    assert.ok(MAPS[`gem_${id}`], id);
  }
});

test('buildings cost real ores, and buildings and parts have a drawing', () => {
  const ids = subjects().map((s) => s.id);
  for (const b of BUILDINGS) {
    assert.ok(Object.keys(b.cost).every((s) => ids.includes(s)), b.id);
    assert.ok(MAPS[b.id], b.id);
  }
  for (const p of PARTS) assert.ok(MAPS[`rocket_${p.id}`], p.id);
});
