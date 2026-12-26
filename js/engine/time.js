// Answers about time. Every value is one number, so lesson files can calculate with it:
//   clock    minutes after midnight, 0 to 1439
//   date     day of a year without 29 February, 1 to 365
//   weekday  1 is Sunday and 7 is Saturday
//   month    1 to 12
import { editDistance, normalize, wrongKeyboard } from './answers.js';

export const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
/** The year of every calendar in the lessons. It starts on a Friday and has no 29 February. */
export const CALENDAR_YEAR = 2027;
const DAY = 24 * 60;
const HALF_DAY = 12 * 60;
const YEAR = 365;

// Other ways children write the names. The single letters are the ones a calendar uses.
const WEEKDAY_NAMES = new Map([
  ...WEEKDAYS.map((name, i) => [name, i + 1]), ...[...'אבגדהוש'].map((letter, i) => [letter, i + 1]),
  ['שלשי', 3], ['רבעי', 4], ['חמשי', 5], ['ששי', 6],
]);
const MONTH_NAMES = new Map([...MONTHS.map((name, i) => [name, i + 1]), ['מרס', 3], ['אבגוסט', 8]]);

/** Goes around a circle that starts at 1: day 8 of the week is day 1 again. */
const around = (n, size) => ((((n - 1) % size) + size) % size) + 1;
const twoDigits = (n) => String(n).padStart(2, '0');

export const daysIn = (month, year = CALENDAR_YEAR) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/** The day of the week on which a month starts: 1 is Sunday. */
export const firstWeekday = (month, year) => new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 1;

/** Day number in the year to { day, month }, and back. */
export function dateParts(n) {
  let day = n;
  for (let month = 1; month <= 12; month++) {
    if (day <= daysIn(month)) return { day, month };
    day -= daysIn(month);
  }
  return null;
}
export function dayOfYear({ day, month }) {
  if (day < 1 || day > daysIn(month)) return null;
  let n = day;
  for (let m = 1; m < month; m++) n += daysIn(m);
  return n;
}

/** 7:05. Midnight is 00:00, as on a digital clock. */
export function clockText(minutes) {
  const t = ((minutes % DAY) + DAY) % DAY;
  const hour = Math.floor(t / 60);
  return `${hour || '00'}:${twoDigits(t % 60)}`;
}
export const digitalText = (minutes) => clockText(minutes).padStart(5, '0');

function dateText(n, write) {
  const parts = dateParts(n);
  if (!parts) throw new Error(`Day ${n} is not in the year`);
  return write(parts);
}

/** How a number looks in a text: "{t:clock}" shows 450 as 7:30. */
export const FORMATS = {
  clock: clockText,
  date: (n) => dateText(n, ({ day, month }) => `${day}.${month}`),
  day: (n) => dateText(n, ({ day, month }) => `${day} ב${MONTHS[month - 1]}`),
  monthname: (n) => dateText(n, ({ month }) => MONTHS[month - 1]),
  dayof: (n) => dateText(n, ({ day }) => String(day)),
  monthof: (n) => dateText(n, ({ month }) => String(month)),
  weekday: (n) => WEEKDAYS[around(n, 7) - 1],
  month: (n) => MONTHS[around(n, 12) - 1],
};

/** Brings a computed answer into the range of its unit, so lessons can write "a + 1" for tomorrow. */
export function settle(unit, value) {
  if (unit === 'clock') return ((value % DAY) + DAY) % DAY;
  if (unit === 'weekday') return around(value, 7);
  return unit === 'month' ? around(value, 12) : value;
}

/** The numbers an answer can be. Used to check lesson files. */
export const inRange = (unit, value) => Number.isInteger(value)
  && value >= (unit === 'clock' ? 0 : 1) && value <= { clock: DAY - 1, date: YEAR, weekday: 7, month: 12 }[unit];

const clean = (raw) => String(raw).replace(/[\u200e\u200f\u2066-\u2069]/g, '').trim();

/** Reads 7:30, 7.30, 730 or 7. Returns minutes, or null when it is not a time. */
export function parseClock(raw) {
  const text = clean(raw);
  const m = text.match(/^(\d{1,2})(?:\s*[:.,;]\s*|\s+)(\d{2})$/) ?? text.match(/^(\d{1,2})(\d{2})$/) ?? text.match(/^(\d{1,2})$/);
  if (!m) return null;
  const [hour, minute] = [Number(m[1]), Number(m[2] ?? 0)];
  return hour > 24 || minute > 59 || (hour === 24 && minute) ? null : (hour * 60 + minute) % DAY;
}

/** The number of a name, and whether it was spelled exactly. A slip counts only when it can mean one name. */
function findName(raw, names) {
  const given = normalize(raw).replace(/^(ב?יום|ב?חודש) /, '');
  const exact = names.get(given) ?? names.get(given.replace(/^ב/, ''));
  if (exact) return { value: exact, exact: true };
  const close = new Set([...names].filter(([name]) => name.length >= 4 && editDistance(given, name) === 1).map(([, n]) => n));
  return close.size === 1 ? { value: [...close][0], exact: false } : null;
}

/** Reads 5.3, 5/3 or 5.3.2027. Returns { day, month }, or null when it is not a date in digits. */
export function parseDate(raw) {
  const m = clean(raw).match(/^(\d{1,2})\s*[./,\-\s]\s*(\d{1,2})(?:\s*[./,\-\s]\s*(?:\d{2}|\d{4}))?$/);
  const [day, month] = [Number(m?.[1]), Number(m?.[2])];
  return day >= 1 && day <= 31 && month >= 1 && month <= 12 ? { day, month } : null;
}

const retry = (reason) => ({ status: 'retry', reason });
const wrong = (reason) => (reason ? { status: 'wrong', reason } : { status: 'wrong' });

function checkClock(raw, { answer, hours24 }) {
  const given = parseClock(raw);
  if (given === null) return retry('clock');
  if (given === answer) return { status: 'correct' };
  // A clock with hands does not tell morning from evening, so 7:30 and 19:30 look the same.
  if ((given - answer) % HALF_DAY === 0) return hours24 ? wrong('half-day') : { status: 'correct' };
  if (given % 60 === answer % 60) return wrong('hour');
  if (Math.floor((given % HALF_DAY) / 60) === Math.floor((answer % HALF_DAY) / 60)) return wrong('minutes');
  return wrong();
}

function checkDate(raw, answer) {
  const given = parseDate(raw);
  if (!given) return retry('date');
  if (given.day > daysIn(given.month)) return wrong('no-such-date');
  if (dayOfYear(given) === answer) return { status: 'correct' };
  const { day, month } = dateParts(answer);
  if (given.day === day) return wrong('month');
  return given.month === month ? wrong('day') : wrong();
}

/** Same results as the other checks: correct | near | wrong | retry, with a reason when it helps. */
export function checkTime(raw, question) {
  const { unit, answer } = question;
  if (clean(raw) === '') return retry(question.set ? 'hands' : 'empty');
  if (unit === 'clock') return checkClock(raw, question);
  if (unit === 'date') return checkDate(raw, answer);
  if (wrongKeyboard(raw, 'he')) return retry('keyboard-he');
  if (/\d/.test(raw)) return retry(unit);
  const given = findName(raw, unit === 'weekday' ? WEEKDAY_NAMES : MONTH_NAMES);
  if (given?.value !== answer) return wrong();
  return { status: given.exact ? 'correct' : 'near' };
}

export const timeAnswer = ({ unit, answer }) => FORMATS[unit](answer);
