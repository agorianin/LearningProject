// English pronunciation through the voices installed with the browser or the computer.

let voice = null;

function pickVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  const english = voices.filter((v) => /^en[-_]/i.test(v.lang));
  voice = english.find((v) => /^en[-_]US/i.test(v.lang) && v.localService) ?? english.find((v) => v.localService) ?? english[0] ?? null;
  return voice;
}

/** Voices load late in some browsers, so wait for them briefly. */
export async function prepareSpeech() {
  if (!globalThis.speechSynthesis || pickVoice()) return;
  await new Promise((resolve) => {
    speechSynthesis.addEventListener('voiceschanged', () => { if (pickVoice()) resolve(); });
    setTimeout(resolve, 1500);
  });
}

export const canSpeak = () => voice !== null;

export function say(text, { slow = false } = {}) {
  if (!voice) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = slow ? 0.55 : 0.8;
  speechSynthesis.speak(utterance);
}

export const hush = () => globalThis.speechSynthesis?.cancel();
