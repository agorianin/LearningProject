// npm run check: verifies every lesson file. Exits with code 1 if anything is wrong.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT, buildIndex, lessonFiles, readJson, readLesson, subjects } from './content.mjs';
import { lessonErrors } from './lesson-rules.mjs';

let problems = 0;
const report = (where, errors) => {
  problems += errors.length;
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${where}`);
  for (const error of errors) console.log(`       ${error}`);
};

for (const { id } of subjects()) {
  const seen = new Map();
  for (const file of lessonFiles(id)) {
    let errors;
    try {
      errors = lessonErrors(readLesson(id, file), { fileName: file, seen });
    } catch (error) {
      errors = [error.message];
    }
    report(`${id}/${file}`, errors);
  }
  const indexPath = join(CONTENT, id, 'index.json');
  const index = buildIndex(id);
  const errors = [];
  if (!existsSync(indexPath) || JSON.stringify(readJson(indexPath)) !== JSON.stringify(index)) {
    errors.push('out of date, run: npm run index');
  }
  index.forEach((l, i) => { if (l.order !== i + 1) errors.push(`lesson numbers skip or repeat at ${l.id}`); });
  report(`${id}/index.json`, errors);
}
console.log(problems ? `\n${problems} problem(s) found` : '\nAll lessons are valid');
process.exitCode = problems ? 1 : 0;
