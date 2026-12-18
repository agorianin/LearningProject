// Shape of the save file. Bump VERSION and add a step to migrate() when it changes.

export const VERSION = 1;

export const newPlayer = (id) => ({
  id,
  nickname: '',
  createdAt: Date.now(),
  points: 0,
  subjectPoints: {},
  ore: {},
  upgrades: [],
  lessons: {},
  exams: {},
  mistakes: {},
  unlockAll: false,
});

export const newSave = () => ({
  version: VERSION,
  activePlayer: 'p1',
  players: { p1: newPlayer('p1') },
  settings: { sound: true },
  parent: { pin: null },
});

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Returns a complete, current-version save, or throws if the data is not one of our saves. */
export function migrate(data) {
  if (!isObject(data) || !isObject(data.players) || !Number.isInteger(data.version)) {
    throw new Error('Not a save file');
  }
  if (data.version > VERSION) throw new Error('Save file comes from a newer version of the game');
  const base = newSave();
  const players = {};
  for (const [id, player] of Object.entries(data.players)) {
    if (!isObject(player)) throw new Error('Not a save file');
    const clean = { ...newPlayer(id), ...player, id };
    for (const field of ['subjectPoints', 'ore', 'lessons', 'exams', 'mistakes']) {
      if (!isObject(clean[field])) throw new Error(`Broken save file: ${field}`);
    }
    if (!Array.isArray(clean.upgrades) || !Number.isFinite(clean.points)) throw new Error('Broken save file');
    players[id] = clean;
  }
  if (!Object.keys(players).length) throw new Error('Not a save file');
  return {
    ...base,
    ...data,
    version: VERSION,
    players,
    activePlayer: players[data.activePlayer] ? data.activePlayer : Object.keys(players)[0],
    settings: { ...base.settings, ...data.settings },
    parent: { ...base.parent, ...data.parent },
  };
}
