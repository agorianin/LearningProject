// Small arithmetic parser for lesson files. Lesson content never reaches eval().
// Supports numbers, variable names, + - * / %, comparisons and parentheses.

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([a-zA-Z_]\w*)|(==|!=|<=|>=|[-+*/%()<>]))/y;

function tokenize(source) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  let end = 0;
  while (source.slice(end).trim() !== '') {
    TOKEN.lastIndex = end;
    const m = TOKEN.exec(source);
    if (!m) throw new Error(`Unexpected character in expression "${source}"`);
    end = TOKEN.lastIndex;
    if (m[1] !== undefined) tokens.push({ kind: 'num', value: Number(m[1]) });
    else if (m[2] !== undefined) tokens.push({ kind: 'name', value: m[2] });
    else tokens.push({ kind: 'op', value: m[3] });
  }
  return tokens;
}

const COMPARE = {
  '==': (a, b) => a === b,
  '!=': (a, b) => a !== b,
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
  '<=': (a, b) => a <= b,
  '>=': (a, b) => a >= b,
};

export function evaluate(source, vars = {}) {
  const tokens = tokenize(String(source));
  let pos = 0;
  const isOp = (...ops) => tokens[pos]?.kind === 'op' && ops.includes(tokens[pos].value);

  function primary() {
    const t = tokens[pos++];
    if (!t) throw new Error(`Expression "${source}" ended too early`);
    if (t.kind === 'num') return t.value;
    if (t.kind === 'name') {
      if (!Object.hasOwn(vars, t.value)) throw new Error(`Unknown variable "${t.value}" in "${source}"`);
      return vars[t.value];
    }
    if (t.value === '-') return -primary();
    if (t.value === '(') {
      const v = comparison();
      if (!isOp(')')) throw new Error(`Missing ")" in "${source}"`);
      pos++;
      return v;
    }
    throw new Error(`Unexpected "${t.value}" in "${source}"`);
  }
  function product() {
    let v = primary();
    while (isOp('*', '/', '%')) {
      const op = tokens[pos++].value;
      const r = primary();
      if (op !== '*' && r === 0) throw new Error(`Division by zero in "${source}"`);
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
    }
    return v;
  }
  function sum() {
    let v = product();
    while (isOp('+', '-')) v = tokens[pos++].value === '+' ? v + product() : v - product();
    return v;
  }
  function comparison() {
    const left = sum();
    if (isOp(...Object.keys(COMPARE))) return COMPARE[tokens[pos++].value](left, sum());
    return left;
  }

  const result = comparison();
  if (pos !== tokens.length) throw new Error(`Unexpected "${tokens[pos].value}" in "${source}"`);
  return result;
}
