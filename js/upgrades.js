// What ore can buy in the hangar. Each id has a drawing in js/ui/sprites.js.
export const UPGRADES = [
  { id: 'wings', place: 'rocket', name: 'כנפיים מוזהבות', cost: { hebrew: 20 } },
  { id: 'engine', place: 'rocket', name: 'מנוע יהלום', cost: { math: 20 } },
  { id: 'antenna', place: 'rocket', name: 'אנטנת אמרלד', cost: { english: 20 } },
  { id: 'copilot', place: 'rocket', name: 'רובוט טייס משנה', cost: { programming: 20 } },
  { id: 'nose', place: 'rocket', name: 'חרטום קרח', cost: { science: 20 } },
  { id: 'dome', place: 'base', name: 'כיפת מגורים', cost: { math: 30, science: 30 } },
  { id: 'greenhouse', place: 'base', name: 'חממת חלל', cost: { english: 30, hebrew: 30 } },
  { id: 'tower', place: 'base', name: 'מגדל תקשורת', cost: { programming: 30, math: 30 } },
  { id: 'rover', place: 'base', name: 'רכב חלל', cost: { hebrew: 40, programming: 40 } },
  { id: 'telescope', place: 'base', name: 'טלסקופ ענק', cost: { science: 50, english: 50 } },
  { id: 'flag', place: 'base', name: 'דגל המפקד', cost: { math: 60, hebrew: 60, english: 60, programming: 60, science: 60 } },
];
