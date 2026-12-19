// Saves to this browser's local storage. Every github.io project page of one user shares
// the same storage, so the key is specific to this game.

export const KEY = 'learning-planets/save';

export const localBackend = (storage = globalThis.localStorage) => ({
  async read() {
    const text = storage.getItem(KEY);
    return text === null ? null : JSON.parse(text);
  },
  async write(save) {
    storage.setItem(KEY, JSON.stringify(save));
  },
  /** Calls back when the game saves from another tab. */
  watch(callback) {
    globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) callback(); });
  },
  /** Copies the stored save under another name, once. */
  async keepCopy(name) {
    const text = storage.getItem(KEY);
    if (text !== null && storage.getItem(`${KEY}/${name}`) === null) storage.setItem(`${KEY}/${name}`, text);
  },
  /** Keeps an unreadable save aside instead of overwriting it. */
  async setAside() {
    const text = storage.getItem(KEY);
    if (text !== null) storage.setItem(`${KEY}/broken-${Date.now()}`, text);
  },
});
