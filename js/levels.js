// The missions. Level N is LEVELS[N - 1]. A level is a list of waves; times are in seconds.
// Harder levels need more of the same pieces, so new ones need no new code.

/** Single foes from random places, one every `every` seconds. */
const rain = (kind, from, to, every) => ({ type: 'rain', kind, from, to, every });
/** A row of small rocks with one gap to fly through. */
const wall = (...at) => ({ type: 'wall', at });
/** Scouts that follow each other in a wave. */
const scouts = (count, ...at) => ({ type: 'scouts', count, at });
/** Gun ships that stay at the top, shoot, and leave after a while. */
const guns = (count, ...at) => ({ type: 'guns', count, at });
/** Repair crystals. */
const repair = (...at) => ({ type: 'repair', at });

export const AREAS = [
  { id: 'belt', name: 'חגורת המטאורים', from: 1, to: 5 },
  { id: 'pirates', name: 'מרחב השודדים', from: 6, to: 10 },
  { id: 'nebula', name: 'הערפילית האפלה', from: 11, to: 15 },
];

export const LEVELS = [
  {
    name: 'המגדלור הראשון',
    story: 'שודדי הרובוטים כיבו את המגדלורים בין הכוכבים. טוס בין המטאורים והדלק את הראשון!',
    length: 75,
    waves: [
      rain('pebble', 2, 24, 1.1), rain('rock', 20, 46, 2.8), rain('pebble', 38, 73, 0.75), rain('rock', 50, 73, 3.6),
      wall(34, 62), repair(24, 46, 64),
    ],
  },
  {
    name: 'גשם של סלעים',
    story: 'החגורה צפופה כאן. חפש את הפתחים בין הסלעים.',
    length: 85,
    waves: [
      rain('pebble', 2, 83, 0.72), rain('rock', 8, 83, 2.5), wall(16, 30, 44, 58, 72, 75), repair(24, 46, 66),
    ],
  },
  {
    name: 'הסיירים',
    story: 'סיירים של השודדים שומרים על המגדלור. הם טסים בשורה, אחד אחרי השני.',
    length: 90,
    waves: [
      rain('pebble', 2, 88, 1.05), rain('rock', 24, 88, 3.6), scouts(6, 7, 17, 28, 38, 49, 59, 69), scouts(8, 79, 81), wall(44, 64), repair(22, 45, 66),
    ],
  },
  {
    name: 'מוקשים בדרך',
    story: 'השודדים פיזרו מוקשים שנמשכים לחללית. פוצץ אותם מרחוק!',
    length: 95,
    waves: [
      rain('pebble', 2, 93, 1.2), rain('rock', 26, 92, 4.5), rain('mine', 8, 93, 2), scouts(6, 18, 44, 70, 86), guns(1, 24, 40), guns(2, 56, 76),
      wall(38, 66), repair(22, 50, 72),
    ],
  },
  {
    name: 'קפטן בורג',
    story: 'קפטן בורג, מפקד החגורה, מחכה ליד המגדלור. התחמק מהיריות שלו ופגע בו!',
    length: 55,
    boss: 'bolt',
    waves: [
      rain('pebble', 2, 54, 1.2), rain('mine', 12, 54, 2.6), rain('rock', 8, 54, 4.8), scouts(7, 7, 26, 44), guns(2, 18, 38), wall(32, 50), repair(24, 40, 53),
    ],
  },
];
