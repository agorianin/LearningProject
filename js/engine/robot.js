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

/**
 * One command per line: "ימינה 3". Loops: "חזור 3" ... "סוף".
 * Returns { program, commandCount } or { error: { line, text, reason } }.
 */
export function parseProgram(source) {
  const lines = (Array.isArray(source) ? source : String(source).split('\n')).map((l) =>
    l.replace(/[\u200e\u200f]/g, '').replace(/([\u05d0-\u05ea])(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim());
  const root = [];
  const stack = [{ body: root, line: 0 }];
  let commandCount = 0;

  for (const [i, text] of lines.entries()) {
    if (text === '') continue;
    const fail = (reason) => ({ error: { line: i + 1, text, reason } });
    const m = /^(\S+)(?: (\d+))?$/.exec(text);
    if (!m) return fail('unknown');
    const [, word, num] = m;
    const count = num === undefined ? 1 : Number(num);
    if (word === 'סוף') {
      if (stack.length === 1) return fail('extra-end');
      stack.pop();
      continue;
    }
    if (word === 'חזור') {
      if (num === undefined || count < 1) return fail('repeat-count');
      const node = { repeat: count, body: [], line: i + 1 };
      stack.at(-1).body.push(node);
      stack.push(node);
      commandCount++;
      continue;
    }
    if (!Object.hasOwn(WORDS, word)) return fail('unknown');
    stack.at(-1).body.push({ move: WORDS[word], steps: count, line: i + 1 });
    commandCount++;
  }
  if (stack.length > 1) {
    const open = stack.at(-1);
    return { error: { line: open.line, text: lines[open.line - 1], reason: 'missing-end' } };
  }
  return { program: root, commandCount };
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
      if (node.repeat) {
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
