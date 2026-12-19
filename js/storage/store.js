// The only place the game reads or writes progress. A backend is any object with async
// read(), write(save) and setAside(), and optionally watch(callback) for changes made elsewhere
// and keepCopy(name) for a copy of the save before its format changes, so Firebase can be added without touching the game.
import { VERSION, migrate, newSave } from './save.js';

export class Store {
  #backend;
  #listeners = new Set();
  #writes = Promise.resolve();

  constructor(backend) {
    this.#backend = backend;
    backend.watch?.(() => this.load().then(() => this.#notify()));
    this.save = newSave();
    this.problem = null; // null | 'unreadable' | 'cannot-save'
  }

  get player() { return this.save.players[this.save.activePlayer]; }

  async load() {
    try {
      const data = await this.#backend.read();
      if (data) {
        const save = migrate(data);
        if (data.version < VERSION) await this.#keepOld(data.version);
        this.save = save;
      }
    } catch (error) {
      console.error('Could not read the saved game', error);
      this.problem = 'unreadable';
      try { await this.#backend.setAside(); } catch { this.problem = 'cannot-save'; }
    }
    return this.save;
  }

  /** Before the first save in a new format, the old one is copied. The game goes on if that fails. */
  async #keepOld(version) {
    try { await this.#backend.keepCopy?.(`version-${version}`); } catch (error) { console.error('Could not copy the old save', error); }
  }

  /** Changes the save through fn, stores it and tells the screens. */
  update(fn) {
    const result = fn(this.save, this.player);
    const snapshot = structuredClone(this.save);
    this.#writes = this.#writes.then(() => this.#backend.write(snapshot)).then(
      () => { if (this.problem === 'cannot-save') this.problem = null; },
      (error) => { console.error('Could not save the game', error); this.problem = 'cannot-save'; },
    ).then(() => this.#notify());
    this.#notify();
    return result;
  }

  /** Resolves once everything written so far is stored. */
  settled() { return this.#writes; }

  exportText() { return JSON.stringify(this.save, null, 2); }

  importText(text) {
    const next = migrate(JSON.parse(text));
    this.update((save) => { Object.assign(save, next); });
  }

  onChange(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #notify() { for (const listener of this.#listeners) listener(this); }
}
