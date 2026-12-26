// What ore can buy in the hangar: ship parts with levels, and buildings for the base.

/** One part per planet. `id` names its drawing (rocket_<id>) in js/ui/sprites.js. */
export const PARTS = [
  { subject: 'math', id: 'engine', name: 'מנוע', gives: 'החללית טסה מהר יותר' },
  { subject: 'hebrew', id: 'wings', name: 'כנפיים', gives: 'תותחי הצד חזקים יותר' },
  { subject: 'english', id: 'antenna', name: 'אנטנה', gives: 'מושכת ערכות תיקון מרחוק' },
  { subject: 'programming', id: 'copilot', name: 'רובוט טייס', gives: 'יורה לבד, לעיתים קרובות יותר' },
  { subject: 'science', id: 'nose', name: 'חרטום', gives: 'מגן גדול יותר' },
  { subject: 'time', id: 'chrono', name: 'שעון חלל', gives: 'האויבים והסלעים נעים לאט יותר' },
];

/** Ore of the part's own planet, for every level. A lesson with 3 stars always earns more than this. */
export const PART_COST = 20;

/** Buildings only decorate the base. Each id has a drawing in js/ui/sprites.js. */
export const BUILDINGS = [
  { id: 'dome', name: 'כיפת מגורים', cost: { math: 30, science: 30 } },
  { id: 'greenhouse', name: 'חממת חלל', cost: { english: 30, hebrew: 30 } },
  { id: 'tower', name: 'מגדל תקשורת', cost: { programming: 30, math: 30 } },
  { id: 'rover', name: 'רכב חלל', cost: { hebrew: 40, programming: 40 } },
  { id: 'telescope', name: 'טלסקופ ענק', cost: { science: 50, english: 50 } },
  { id: 'clocktower', name: 'מגדל השעון', cost: { time: 60, math: 40 } },
  { id: 'flag', name: 'דגל המפקד', cost: { math: 60, hebrew: 60, english: 60, programming: 60, science: 60 } },
];
