// Short synthesised sound effects. No audio files.

let audio = null;
let enabled = true;
export const setSound = (on) => { enabled = on; };

function context() {
  if (!enabled) return null;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}

function tone(freq, start, length, { type = 'square', volume = 0.05, to = freq } = {}) {
  const ctx = context();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

function crunch(length, volume, cutoff) {
  const ctx = context();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const play = {
  step: () => tone(330, 0, 0.06, { volume: 0.03 }),
  dig: () => { crunch(0.22, 0.35, 1800); tone(620, 0.1, 0.12, { to: 980 }); },
  crack: () => { crunch(0.12, 0.2, 700); tone(190, 0, 0.18, { type: 'triangle', volume: 0.08, to: 130 }); },
  buy: () => [523, 659, 880].forEach((f, i) => tone(f, i * 0.07, 0.14)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22)),
  shot: () => tone(880, 0, 0.05, { volume: 0.012, to: 520 }),
  boom: (size = 1) => crunch(0.15 + 0.12 * size, Math.min(0.4, 0.14 + 0.08 * size), 1100),
  hurt: () => { crunch(0.3, 0.4, 600); tone(240, 0, 0.25, { type: 'sawtooth', volume: 0.06, to: 80 }); },
  clink: () => tone(1500, 0, 0.05, { type: 'triangle', volume: 0.04, to: 1900 }),
  repair: () => [660, 990].forEach((f, i) => tone(f, i * 0.06, 0.12, { volume: 0.04 })),
  alarm: () => [0, 0.3, 0.6].forEach((at) => tone(330, at, 0.22, { type: 'sawtooth', volume: 0.04, to: 440 })),
  beacon: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, { type: 'triangle', volume: 0.07 })),
  launch: () => { crunch(1.4, 0.35, 500); tone(90, 0, 1.3, { type: 'sawtooth', volume: 0.05, to: 420 }); },
};
