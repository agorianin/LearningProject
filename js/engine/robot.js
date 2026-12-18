// Robot missions: command parser, simulator and solver.
// Grid characters: S start, D goal, # rock, . empty, anything else is a label the robot can stand on.

const DIRECTIONS = {
  right: { dr: 0, dc: 1, he: 'ימינה' },
  left: { dr: 0, dc: -1, he: 'שמאלה' },
  up: { dr: -1, dc: 0, he: 'למעלה' },
  down: { dr: 1, dc: 0, he: 'למטה' },
};
const WORDS = {
  ימינה: 'right', ימין: 'right',
  שמאלה: 'left', שמאל: 'left',
  למעלה: 'up', מעלה: 'up',
  למטה: 'down', מטה: 'down',
};
// Limit on all work done in one run, so loops that go nowhere cannot freeze the page.
const MAX_WORK = 2000;

const OPENERS = new Set(['חזור', 'אם', 'פקודה']);
const RESERVED = new Set([...Object.keys(WORDS), ...OPENERS, 'סוף', 'אחרת', 'פנוי', 'חסום']);
const tidy = (line) => line.replace(/[\u200e\u200f]/g, '').replace(/([\u05d0-\u05ea])(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim();

/**
 * One command per line:
 *   ימינה 3                                  moves
 *   חזור 3 ... סוף                           loop
 *   אם פנוי ימינה ... [אחרת ...] סוף         condition; חסום means a rock or the edge of the board
 *   פקודה מדרגה ... סוף                      defines a command, used later as: מדרגה, or מדרגה 3
 * Every line counts as a command, except סוף and אחרת.
 * Returns { program, commandCount } or { error: { line, text, reason } }.
 */
export function parseProgram(source) {
  const lines = (Array.isArray(source) ? source : String(source).split('\n')).map(tidy);
  const root = [];
  const stack = [{ kind: 'root', body: root, line: 0 }];
  const own = new Map();
  let commandCount = 0;

  for (const [i, text] of lines.entries()) {
    if (text === '') continue;
    const line = i + 1;
    const fail = (reason) => ({ error: { line, text, reason } });
    const top = stack.at(-1);
    const [word, ...rest] = text.split(' ');
    const open = (kind, body, extra) => { stack.push({ kind, body, line, ...extra }); commandCount++; };

    if (text === 'סוף') {
      if (top.kind === 'root') return fail('extra-end');
      stack.pop();
      if (top.kind === 'define') own.set(top.name, top.body);
      continue;
    }
    if (text === 'אחרת') {
      if (top.kind !== 'if') return fail('else');
      stack[stack.length - 1] = { ...top, kind: 'else', body: top.node.otherwise };
      continue;
    }
    if (word === 'אם') {
      const [state, direction] = rest;
      if (rest.length !== 2 || !['פנוי', 'חסום'].includes(state) || !Object.hasOwn(WORDS, direction)) return fail('condition');
      const node = { test: { move: WORDS[direction], free: state === 'פנוי' }, then: [], otherwise: [], line };
      top.body.push(node);
      open('if', node.then, { node });
      continue;
    }
    if (word === 'פקודה') {
      const [name] = rest;
      if (rest.length !== 1 || top.kind !== 'root' || !/^[\u05d0-\u05ea]+$/.test(name) || RESERVED.has(name) || own.has(name)) return fail('define');
      open('define', [], { name });
      continue;
    }
    if (rest.length > 1 || (rest.length === 1 && !/^\d+$/.test(rest[0]))) return fail('unknown');
    const count = rest.length ? Number(rest[0]) : 1;
    if (word === 'חזור') {
      if (!rest.length || count < 1) return fail('repeat-count');
      const node = { repeat: count, body: [], line };
      top.body.push(node);
      open('repeat', node.body);
      continue;
    }
    if (own.has(word)) top.body.push({ repeat: count, body: own.get(word), line });
    else if (Object.hasOwn(WORDS, word)) top.body.push({ move: WORDS[word], steps: count, line });
    else return fail('unknown');
    commandCount++;
  }
  if (stack.length > 1) {
    const { line } = stack.at(-1);
    return { error: { line, text: lines[line - 1], reason: 'missing-end' } };
  }
  return { program: root, commandCount };
}

/** How deep each line sits inside loops, conditions and definitions, for showing programs. */
export function indents(lines) {
  let depth = 0;
  return lines.map((line) => {
    const [word] = tidy(line).split(' ');
    if (word === 'סוף' || word === 'אחרת') depth = Math.max(0, depth - 1);
    const own = depth;
    if (OPENERS.has(word) || word === 'אחרת') depth++;
    return own;
  });
}

export function findCell(grid, char) {
  for (let r = 0; r < grid.length; r++) {
    const c = [...grid[r]].indexOf(char);
    if (c !== -1) return { r, c };
  }
  return null;
}

const cellAt = (grid, r, c) => (r < 0 || r >= grid.length ? undefined : [...grid[r]][c]);

/** Runs a parsed program. Returns the path walked and where (and why) the robot stopped. */
export function simulate(grid, program) {
  const at = findCell(grid, 'S');
  const path = [{ ...at, line: 0 }];
  let crash = null;
  let work = 0;
  const tired = (line) => {
    if (++work > MAX_WORK) crash = { line, reason: 'too-long' };
    return crash !== null;
  };

  function run(nodes) {
    for (const node of nodes) {
      if (node.test) {
        const { dr, dc } = DIRECTIONS[node.test.move];
        const next = cellAt(grid, at.r + dr, at.c + dc);
        const free = next !== undefined && next !== '#';
        if (!tired(node.line)) run(free === node.test.free ? node.then : node.otherwise);
      } else if (node.body) {
        for (let i = 0; i < node.repeat && !tired(node.line); i++) run(node.body);
      } else {
        const { dr, dc } = DIRECTIONS[node.move];
        for (let i = 0; i < node.steps && !tired(node.line); i++) {
          const cell = cellAt(grid, at.r + dr, at.c + dc);
          if (cell === undefined || cell === '#') crash = { line: node.line, reason: cell === '#' ? 'rock' : 'edge' };
          else {
            at.r += dr;
            at.c += dc;
            path.push({ ...at, line: node.line });
          }
        }
      }
      if (crash) return;
    }
  }
  run(program);
  const cell = cellAt(grid, at.r, at.c);
  return { path, crash, end: { ...at }, cell, reached: !crash && cell === 'D' };
}

/** Shortest program (fewest commands) from S to D, as Hebrew lines, or null. */
export function solve(grid) {
  const start = findCell(grid, 'S');
  const goal = findCell(grid, 'D');
  if (!start || !goal) return null;
  const key = (p) => `${p.r},${p.c}`;
  const seen = new Map([[key(start), []]]);
  const queue = [start];
  while (queue.length) {
    const p = queue.shift();
    const lines = seen.get(key(p));
    if (key(p) === key(goal)) return lines;
    for (const { dr, dc, he } of Object.values(DIRECTIONS)) {
      for (let n = 1; ; n++) {
        const q = { r: p.r + dr * n, c: p.c + dc * n };
        const cell = cellAt(grid, q.r, q.c);
        if (cell === undefined || cell === '#') break;
        if (seen.has(key(q))) continue;
        seen.set(key(q), [...lines, `${he} ${n}`]);
        queue.push(q);
      }
    }
  }
  return null;
}

/** Checks a command typed in place of the "?" line. Any command that brings the robot to D is right. */
export function checkMissing(raw, { grid, code }) {
  if (String(raw).trim() === '') return { status: 'retry', reason: 'empty' };
  if (/[a-z]/i.test(raw) && !/[\u05d0-\u05ea]/.test(raw)) return { status: 'retry', reason: 'keyboard-he' };
  const parsed = parseProgram(code.map((line) => (line === '?' ? String(raw) : line)));
  if (parsed.error) {
    const line = code.indexOf('?') + 1;
    return parsed.error.line === line && parsed.error.reason === 'unknown'
      ? { status: 'retry', reason: 'command', detail: parsed.error } : { status: 'wrong' };
  }
  const run = simulate(grid, parsed.program);
  if (run.reached) return { status: 'correct' };
  return { status: 'wrong', reason: run.crash ? `crash-${run.crash.reason}` : 'not-there' };
}

/** Checks a typed program against a mission. Typing errors are retries, not mistakes. */
export function checkRobot(raw, { grid, maxCommands }) {
  if (String(raw).trim() === '') return { status: 'retry', reason: 'empty' };
  if (/[a-z]/i.test(raw) && !/[\u05d0-\u05ea]/.test(raw)) return { status: 'retry', reason: 'keyboard-he' };
  const parsed = parseProgram(raw);
  if (parsed.error) return { status: 'retry', reason: 'command', detail: parsed.error };
  const run = simulate(grid, parsed.program);
  if (run.reached && parsed.commandCount > maxCommands) return { status: 'wrong', reason: 'too-many', run };
  if (run.reached) return { status: 'correct', run };
  return { status: 'wrong', reason: run.crash ? `crash-${run.crash.reason}` : 'not-there', run };
}
