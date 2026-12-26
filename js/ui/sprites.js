// All artwork: pixel maps drawn to canvases, so the repository holds no image files.

const BASE = {
  o: '#10182b', w: '#f5f7ff', g: '#b9c2da', d: '#6f7a9c', v: '#37bfe0', V: '#c4f3ff',
  r: '#ff7a2f', R: '#cf4f14', y: '#ffd045', Y: '#d8941a', k: '#3a4464', n: '#8a5a34', N: '#5f3b20', l: '#69c45a', L: '#3b8a3c',
};

export const THEMES = {
  math: { a: '#dffcff', b: '#4fd5e6', c: '#1b8fa6', ground: ['#4a6b85', '#3d5a73', '#334c62', '#283d50'], planet: ['#1d5f7a', '#2f8fa8', '#5cc3cf', '#b5ecec'] },
  hebrew: { a: '#fff3b0', b: '#ffc629', c: '#c07f0c', ground: ['#b8773f', '#a0622f', '#875026', '#6c3d1c'], planet: ['#9c4a22', '#cc7430', '#eba548', '#ffdc8a'] },
  english: { a: '#cbffe1', b: '#2fcf7a', c: '#118046', ground: ['#6b8a42', '#5a7637', '#48602c', '#384c22'], planet: ['#1c6a8c', '#2c9361', '#58b85a', '#b4e07d'] },
  programming: { a: '#ffd5da', b: '#ff4d67', c: '#a81a36', ground: ['#6b3a52', '#593045', '#472538', '#361b2a'], planet: ['#42204f', '#7d2d5c', '#bd4262', '#f58a7c'] },
  science: { a: '#ffffff', b: '#a9d6ff', c: '#5f97d6', ground: ['#a3bad8', '#8ba5c8', '#7490b6', '#5d79a0'], planet: ['#4a63ad', '#7f9fdc', '#b8d2f5', '#f4faff'] },
  time: { a: '#f3e2ff', b: '#b57bff', c: '#6b35c4', ground: ['#5f5590', '#50477c', '#423a69', '#342e55'], planet: ['#33206b', '#6340b3', '#9c72e0', '#ecd6ff'] },
};

/** Left halves to whole symmetrical rows. */
const both = (rows) => rows.map((row) => row + [...row].reverse().join(''));

export const MAPS = {
  gem_math: [
    '..oooooo..', '.oaaaabbo.', 'oaaaabbbbo', 'oaabbbbbco', '.obbbbbco.', '..obbbco..', '...obco...', '....oo....'],
  gem_hebrew: [
    '..........', '..ooooooo.', '.oaaaaabco', 'oaaaaabbco', 'obbbbbbcco', 'obbbbbbco.', 'oooooooo..', '..........'],
  gem_english: [
    '...oooo...', '..oaabbo..', '.oaabbbco.', '.oabbbbco.', '.oabbbbco.', '.oabbbcco.', '..obbcco..', '...oooo...'],
  gem_programming: [
    '....oo....', '...oabo...', '..oaabbo..', '.oaaabbbo.', '.oaaabbco.', '..oaabco..', '...oabo...', '....oo....'],
  gem_science: [
    '.oooooooo.', 'oaaaaabbbo', 'oaaaabbbbo', 'oaaabbbbco', 'oaabbbbcco', 'oabbbbccco', 'obbbbcccco', '.oooooooo.'],
  gem_time: [
    'oooooooooo', '.oaaaabbo.', '..oaabbo..', '...oabo...', '...oabo...', '..oabbco..', '.oabbbbco.', 'oooooooooo'],
  star: [
    '.....o.....', '....oyo....', '....oyo....', '.ooooyoooo.', 'oyyyyyyyyyo', '.oyyyyyyyo.', '..oyyyyyo..', '..oyyyyyo..', '.oyyoooyyo.', '.ooo...ooo.'],
  lock: [
    '..oooo..', '.og..go.', '.og..go.', 'oooooooo', 'oyyyyyyo', 'oyyooyyo', 'oyyooyyo', 'oyyyyyYo', 'oooooooo'],
  astronaut: [
    '...oooooo...', '..owwwwwwo..', '.owwwwwwwgo.', '.ovvvvvwwgo.', 'ovVVvvvvwgo.', 'ovVvvvvvwgo.', '.ovvvvvwwgo.', '..owwwwwgo..',
    '.oooooooooo.', 'ogwwrrrwwgko', 'oowwwwwwwgko', 'owwoggggowgo', 'oooowwwwgooo', '..owwoowgo..', '..okkookko..', '..oooooooo..'],
  drill: ['....oo', '..ooyo', 'ooyyYo', '..ooYo', '....oo'],
  robot: [
    '.....oo.....', '.....yo.....', '..oooooooo..', '.oggggggddo.', '.ogVoggVodo.', '.ogvoggvodo.', '.oggggggddo.', '..oooooooo..',
    '.orrrrrrRRo.', 'oorryyrrRRoo', '.oooooooooo.', '..okko.okko.'],
  rocket: [
    '........o........', '.......owo.......', '......owwgo......', '......owwgo......', '.....owwwwgo.....', '.....owwwwgo.....',
    '....owwwwwwgo....', '....owwooowgo....', '....owovvvogo....', '....owovVvogo....', '....owovvvogo....', '....owwooowgo....',
    '....owwwwwwgo....', '....orrrrrrRo....', '....owwwwwwgo....', '....owwwwwwgo....', '...oowwwwwwgoo...', '..orowwwwwwgoRo..',
    '.orrowwwwwwgoRRo.', '.orrowwwwwwgoRRo.', '.orroooooooooRRo.', '.ooo..okkko..ooo.'],
  rocket_nose: [
    '........o........', '.......oao.......', '......oabco......', '......oabco......', '.....oaabbco.....', '.....oabbbco.....'],
  rocket_antenna: ['.oo..', 'oabo.', 'obco.', '.ooo.', '..o..', '..o..', '..o..'],
  rocket_wings: ['....oo', '...oao', '..oabo', '.oabbo', 'oabbco', 'obbcco', 'oooooo'],
  rocket_engine: ['ooooooooo', 'oaabbbcco', 'ooooooooo', '.oco.oco.'],
  rocket_copilot: ['ogggo', 'ogvVo', 'orrro'],
  flame: ['ryyyr', '.ryr.', '.ryr.', '..r..'],
  rocket_cannon: ['.oo.', 'oabo', 'oabo', 'oabo', 'oabo', 'obco', '.oo.'],
  rocket_chrono: ['.bbbbc.', 'bwwwwwc', 'bwwowwc', 'bwwowwc', 'bwwwowc', 'cwwwwwc', '.ccccc.'],
  rocket_booster: ['.ooo.', 'oaabo', 'oabbo', 'oabbo', 'obbco', 'ooooo', '.oco.'],
  dome: [
    '.......oooooo.......', '.....ooVVvvvvoo.....', '...ooVVvvvvvvvvoo...', '..oVVvvvvvvvvvvvvo..', '.oVVvvvvvvvvvvvvvvo.', '.oVvvvvvvvvvvvvvvvo.',
    'oVvvvvvoooooovvvvvvo', 'oVvvvvvowwwgovvvvvvo', 'oVvvvvvowwwgovvvvvvo', 'oooooooowwwgoooooooo', 'ogggggggowgoggggdddo', 'oooooooooooooooooooo'],
  greenhouse: [
    '..oooooooooooooo..', '.oVVvvvovvvovvvvo.', 'oVVvvvvovvvovvvvvo', 'ovvlvvvolvvovvlvvo', 'ovlllvvollvovlllvo', 'ovvLvvvolLvovvLvvo', 'ovlLlvvoLlvovlLlvo',
    'oooooooooooooooooo', 'onnnNnnnnNnnnnNnNo', 'oooooooooooooooooo'],
  tower: [
    '....or....', '....oo....', '.oo.gg.oo.', 'owwooooggo', '.ogggggdo.', '..oooooo..', '...ogdo...', '...ogdo...', '..ogoodo..', '..ogoodo..', '..ogggdo..',
    '.ogo..odo.', '.ogo..odo.', '.oggggddo.', 'ogo....odo', 'ogo....odo', 'oooooooooo'],
  rover: [
    '....ooooo.....', '...ovVvvo.....', '..ovVvvvoooo..', '.orrrrrrrrRRo.', 'orrrrrrrrrRRRo', 'oooooooooooooo', '.okkoo.ookkoo.', '.okgkoookgko..', '..ooo...ooo...'],
  telescope: [
    '..........ooo.', '........oowwgo', '......oowwwgo.', '....oowwwwgo..', '..oowwwwggo...', '.ovVwwwgoo....', '.ovvwgoo......', '..oooodo......', '.....ogdo.....',
    '....ogoodo....', '...ogo..odo...', '..ooo....ooo..'],
  clocktower: [
    '.....oo.....', '....orro....', '...orrrRo...', '..orrrrrRo..', '.orrrrrrRRo.', 'oooooooooooo', '.oggwwwwddo.', '.ogwwowwwdo.', '.ogwwowwwdo.',
    '.ogwwooowdo.', '.ogwwwwwwdo.', '.oggwwwwddo.', '.ogggggdddo.', '.ogggoogddo.', '.ogggoogddo.', '.ogggoogddo.', 'oooooooooooo'],
  flag: [
    'oo........', 'orrrroo...', 'orryyrrroo', 'orryyrrRRo', 'orrrrrRRRo', 'orroorRRoo', 'ooo..ooo..', 'og........', 'og........', 'og........', 'og........', 'oggo......', 'oooo......'],
  gear: ['...oo...', '.ooggoo.', '.oggggo.', 'oggoogdo', 'oggoogdo', '.oggddo.', '.ooddoo.', '...oo...'],
  speaker: ['...o...o.', '..oo.o..o', 'oowo..o.o', 'owwo..o.o', 'owwo..o.o', 'oowo..o.o', '..oo.o..o', '...o...o.'],
  speaker_off: ['...o.....', '..oo.....', 'oowo.R.R.', 'owwo..R..', 'owwo..R..', 'oowo.R.R.', '..oo.....', '...o.....'],
  fuel: ['..ooo.oo.', '..oyo.oro', '.ooooooo.', 'orrrrrrro', 'orwrrrRro', 'orwrrrRro', 'orrrrrRro', 'orrrrrRro', 'oRRRRRRRo', 'ooooooooo'],
  shield: ['ooooooooo', 'oVVVvvvvo', 'oVVvvvvvo', 'oVvvvvvvo', 'oVvvvvvvo', '.ovvvvvo.', '.ovvvvvo.', '..ovvvo..', '...ovo...', '....o....'],
  power: ['....ooo.', '...oyyo.', '..oyyo..', '.oyyooo.', 'oyyyyyyo', '.oooyyo.', '..oyyo..', '.oyyo...', '.oyo....', '.oo.....'],
  repair: ['.oooooooo.', 'owwwwwwwwo', 'owwwllwwwo', 'owwwllwwwo', 'owllllllwo', 'owllllllwo', 'owwwllwwwo', 'owwwllwwwo', 'owwwwwwwwo', '.oooooooo.'],
  scout: both([
    '.....oooo', '....ogwww', 'oo.oggggg', 'oRoogoooo', 'oRRogoyyo', 'oRRogoyyo', 'oRRogoooo', 'oRooggggg', 'oo.oddddd', '....oRRRR', '.....oooo',
    '......oyo', '.......oo']),
  gunship: both([
    '.......ooooo', '......oggggg', '.ooo.ogwwggg', '.okooogggggg', '.okogoooooog', '.okogoRRRRoo', '.okogoRyyRRR', 'ookogooooooo', 'okkoogggdddd',
    'okkooooddddd', 'okko..oRRRRR', 'okko...ooooo', 'oyyo.....okk', '.oo......okk', '.........ooo']),
  mine: both([
    '.......o', '..o....o', '.oRo.ooo', '..ooodgg', '...odggg', '..odggRR', '..odgRyy', 'ooogRRyy', 'ooogRRyy', '..odgRyy', '..odggRR', '...odddd',
    '..ooodkk', '.oRo.ooo', '..o....o', '.......o']),
  map: ['oooooooo', 'ollovvvo', 'olllovvo', 'olLlovro', 'ovoolvvo', 'ovvolllo', 'ovvvollo', 'oooooooo'],
};

const paletteFor = (subject) => ({ ...BASE, ...(THEMES[subject] ?? THEMES.math) });

function paint(ctx, rows, palette, dx = 0, dy = 0, mirror = false) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!palette[ch]) return;
    ctx.fillStyle = palette[ch];
    ctx.fillRect(dx + (mirror ? row.length - 1 - x : x), dy + y, 1, 1);
  }));
}

function makeCanvas(width, height, className) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.className = `px ${className ?? ''}`;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

export function sprite(name, { subject, className, palette } = {}) {
  const rows = MAPS[name];
  const canvas = makeCanvas(rows[0].length, rows.length, `px-${name} ${className ?? ''}`);
  paint(canvas.getContext('2d'), rows, { ...paletteFor(subject), ...palette });
  return canvas;
}

export const gem = (subject, className) => sprite(`gem_${subject}`, { subject, className: `gem ${className ?? ''}` });
export const star = (full) => sprite('star', { className: full ? 'is-full' : 'is-empty', palette: full ? {} : { y: '#c9c3b4', o: '#8f897b' } });

/** The player's ship. `parts` holds the level of each part by subject; strong wings and engines also look different. */
export function rocket(parts = {}, { flame = false, className } = {}) {
  const canvas = makeCanvas(25, 36, `px-rocket ${className ?? ''}`);
  const ctx = canvas.getContext('2d');
  const level = (subject) => parts[subject] ?? 0;
  if (level('english')) paint(ctx, MAPS.rocket_antenna, paletteFor('english'), 10, 0);
  if (level('hebrew') >= 4) {
    paint(ctx, MAPS.rocket_cannon, paletteFor('hebrew'), 0, 16);
    paint(ctx, MAPS.rocket_cannon, paletteFor('hebrew'), 21, 16, true);
  }
  if (level('hebrew')) {
    paint(ctx, MAPS.rocket_wings, paletteFor('hebrew'), 0, 21);
    paint(ctx, MAPS.rocket_wings, paletteFor('hebrew'), 19, 21, true);
  }
  if (level('math') >= 4) {
    paint(ctx, MAPS.rocket_booster, paletteFor('math'), 3, 27);
    paint(ctx, MAPS.rocket_booster, paletteFor('math'), 17, 27, true);
  }
  paint(ctx, MAPS.rocket, BASE, 4, 7);
  if (level('science')) paint(ctx, MAPS.rocket_nose, paletteFor('science'), 4, 7);
  if (level('programming')) paint(ctx, MAPS.rocket_copilot, BASE, 10, 15);
  if (level('time')) paint(ctx, MAPS.rocket_chrono, paletteFor('time'), 9, 21);
  if (level('math')) paint(ctx, MAPS.rocket_engine, paletteFor('math'), 8, 28);
  if (flame) paint(ctx, MAPS.flame, BASE, 10, 32);
  return canvas;
}

// ---- Procedural textures -------------------------------------------------

function hash(x, y, z) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, z) {
  const [xi, yi, zi] = [x, y, z].map(Math.floor);
  const [u, v, w] = [x - xi, y - yi, z - zi].map((t) => t * t * (3 - 2 * t));
  const mix = (a, b, t) => a + (b - a) * t;
  const edge = (dy, dz) => mix(hash(xi, yi + dy, zi + dz), hash(xi + 1, yi + dy, zi + dz), u);
  return mix(mix(edge(0, 0), edge(1, 0), v), mix(edge(0, 1), edge(1, 1), v), w);
}

/** Bigger machines are built from blocks: [x, y, width, height, colour]. */
function boxes(name, width, height, list) {
  const canvas = makeCanvas(width, height, `px-${name}`);
  const ctx = canvas.getContext('2d');
  for (const [x, y, w, h, color] of list) {
    ctx.fillStyle = BASE.o;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = BASE[color];
    ctx.fillRect(x, y, w, h);
    if (h < 4 || w < 4) continue;
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(x, y, w, 1);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(x, y + h - 1, w, 1);
  }
  return canvas;
}

/** A space lighthouse. The missions light it again. */
export const beacon = ({ lit = false } = {}) => boxes(`beacon${lit ? ' is-lit' : ''}`, 44, 62, [
  [9, 47, 26, 8, 'd'], [4, 53, 36, 7, 'k'], [12, 43, 20, 5, 'g'],
  [15, 20, 14, 23, 'w'], [15, 25, 14, 5, 'r'], [15, 35, 14, 5, 'r'],
  [11, 17, 22, 4, 'd'], [14, 7, 16, 10, lit ? 'y' : 'k'], [19, 9, 6, 6, lit ? 'w' : 'o'],
  [12, 4, 20, 3, 'r'], [20, 1, 4, 3, 'r'],
]);

/** Captain Bolt: a robot with a bandana, one eye and two cannons. */
export const captain = () => boxes('captain', 74, 52, [
  [24, 42, 8, 6, 'k'], [42, 42, 8, 6, 'k'],
  [3, 22, 12, 20, 'k'], [59, 22, 12, 20, 'k'], [5, 42, 8, 7, 'd'], [61, 42, 8, 7, 'd'], [3, 26, 12, 3, 'y'], [59, 26, 12, 3, 'y'],
  [15, 24, 44, 19, 'd'], [22, 28, 30, 11, 'g'], [32, 29, 10, 4, 'y'], [35, 33, 4, 5, 'Y'],
  [21, 4, 32, 21, 'g'], [56, 5, 7, 4, 'r'], [60, 9, 4, 6, 'R'], [19, 2, 36, 6, 'r'],
  [24, 10, 10, 8, 'o'], [40, 10, 10, 8, 'y'], [44, 13, 4, 4, 'R'],
  [27, 20, 20, 3, 'k'], [30, 20, 2, 3, 'w'], [36, 20, 2, 3, 'w'], [42, 20, 2, 3, 'w'],
]);

/** A rock with an uneven edge. */
export function rock(radius, seed, colors = ['#a3968a', '#857a71', '#675e58', '#4b4543']) {
  const size = radius * 2 + 3;
  const canvas = makeCanvas(size, size, 'px-rock');
  const ctx = canvas.getContext('2d');
  const edge = (x, y) => {
    const d = Math.hypot(x, y) || 1;
    return d - (radius + 1) * (0.72 + 0.4 * noise((x / d) * 1.6 + seed * 5 + 9, (y / d) * 1.6 + 9, seed));
  };
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const [x, y] = [px - radius - 1, py - radius - 1];
      const gap = edge(x, y);
      if (gap > 0) continue;
      const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => edge(x + dx, y + dy) > 0);
      const light = (x * 0.5 + y * 0.8) / radius + noise(px / 3 + seed * 11, py / 3, 5) * 1.3 - 0.65;
      ctx.fillStyle = rim ? BASE.o : colors[Math.max(0, Math.min(3, Math.floor((light + 1) * 2)))];
      ctx.fillRect(px, py, 1, 1);
    }
  }
  return canvas;
}

/** The same drawing in one colour, shown for a moment when something is hit. */
export function silhouette(canvas, color = '#ffffff') {
  const copy = makeCanvas(canvas.width, canvas.height);
  const ctx = copy.getContext('2d');
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, copy.width, copy.height);
  return copy;
}

const textureCache = new Map();

/** A 16x16 block. richness 0..1 sets how much ore shows; cracked draws the break lines. */
export function blockUrl(subject, { richness = 0, cracked = false, seed = 1, dark = 0 } = {}) {
  const key = [subject, richness, cracked, seed, dark].join();
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = makeCanvas(16, 16);
  const ctx = canvas.getContext('2d');
  const { ground, a, b, c } = THEMES[subject];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = ground[Math.min(3, Math.floor(hash(x, y, seed) * 3.2))];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const spots = Math.round(richness * 7);
  for (let i = 0; i < spots; i++) {
    const x = 2 + Math.floor(hash(i, 7, seed) * 10);
    const y = 2 + Math.floor(hash(i, 13, seed) * 10);
    for (const [dx, dy, color] of [[0, 0, a], [1, 0, b], [0, 1, b], [1, 1, b], [2, 1, c], [1, 2, c]]) {
      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }
  if (cracked) {
    ctx.fillStyle = '#10182b';
    for (const [x, y] of [[7, 2], [7, 3], [8, 4], [8, 5], [7, 6], [6, 7], [5, 8], [4, 8], [3, 9], [8, 7], [9, 8], [10, 9], [11, 9], [12, 10], [9, 10], [8, 11], [8, 12], [9, 13]]) ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(15, 0, 1, 16);
  if (dark) { ctx.fillStyle = `rgba(10,14,28,${dark})`; ctx.fillRect(0, 0, 16, 16); }
  const url = `url(${canvas.toDataURL()})`;
  textureCache.set(key, url);
  return url;
}

/** A slowly turning pixel planet. It stops by itself once it leaves the page. */
export function planet(subject, { size = 40, turning = true } = {}) {
  const canvas = makeCanvas(size, size, 'px-planet');
  const ctx = canvas.getContext('2d');
  const { planet: colors, b } = THEMES[subject];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const shades = colors.map(rgb);
  const ore = rgb(b);
  const seed = Object.keys(THEMES).indexOf(subject) * 17 + 3;
  const image = ctx.createImageData(size, size);

  function frame(angle) {
    const radius = size / 2;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const at = (py * size + px) * 4;
        const x = (px + 0.5 - radius) / radius;
        const y = (py + 0.5 - radius) / radius;
        const flat = x * x + y * y;
        if (flat > 1) { image.data[at + 3] = 0; continue; }
        const z = Math.sqrt(1 - flat);
        const [rx, rz] = [x * cos + z * sin, z * cos - x * sin];
        const n = noise(rx * 2.2 + seed, y * 2.2 + seed, rz * 2.2 + seed) * 0.65
          + noise(rx * 5 + seed, y * 5 + seed, rz * 5 + seed) * 0.35;
        const spark = noise(rx * 9 + seed * 2, y * 9, rz * 9) > 0.84;
        const color = spark ? ore : shades[Math.max(0, Math.min(3, Math.floor((n - 0.22) * 7)))];
        const light = x * 0.5 - y * 0.6 + z * 0.65;
        const shade = light > 0.55 ? 1.08 : light > 0.2 ? 0.92 : light > -0.15 ? 0.68 : 0.45;
        for (let i = 0; i < 3; i++) image.data[at + i] = Math.min(255, color[i] * shade);
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  let angle = seed;
  frame(angle);
  if (turning) {
    let shown = false;
    const timer = setInterval(() => {
      if (canvas.isConnected) shown = true;
      else if (shown) { clearInterval(timer); return; }
      if (document.hidden || !shown) return;
      angle += 0.035;
      frame(angle);
    }, 130);
  }
  return canvas;
}
