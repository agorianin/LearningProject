// npm run index: rebuilds content/<subject>/index.json after lessons are added or renamed.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT, buildIndex, subjects } from './content.mjs';

for (const { id } of subjects()) {
  const index = buildIndex(id);
  writeFileSync(join(CONTENT, id, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
  console.log(`${id}: ${index.length} lessons`);
}
