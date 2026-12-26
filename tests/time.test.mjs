import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerText, check, instantiate } from '../js/engine/questions.js';
import {
  CALENDAR_YEAR, FORMATS, MONTHS, WEEKDAYS, clockText, dateParts, dayOfYear, daysIn, digitalText, firstWeekday, parseClock, parseDate,
} from '../js/engine/time.js';
import { lessonErrors } from '../tools/lesson-rules.mjs';
import { lessonFiles, readLesson } from '../tools/content.mjs';
import { seeded } from './pilot.mjs';

const ask = (unit, answer, more = {}) => ({ type: 'time', unit, answer, ...more });
const result = (question, raw) => { const { status, reason } = check(question, raw); return reason ? `${status} ${reason}` : status; };
const realDate = (n) => new Date(Date.UTC(CALENDAR_YEAR, 0, n)); // day n of the year, by the computer's own calendar

test('a time can be typed in many ways', () => {
  for (const raw of ['7:05', '07:05', ' 7 : 05 ', '7.05', '7,05', '705', '0705', '7 05', '\u200f7:05']) assert.equal(parseClock(raw), 425, raw);
  assert.deepEqual(['7', '12', '0:00', '24:00', '23:59', '1230'].map(parseClock), [420, 720, 0, 0, 1439, 750]);
  for (const raw of ['', 'שבע', '7:5', '7:60', '25:00', '24:30', '7:300', '-7:30', '7:']) assert.equal(parseClock(raw), null, raw);
});

test('hands do not tell morning from evening, a 24-hour clock does', () => {
  const hands = ask('clock', 450);
  assert.deepEqual(['7:30', '19:30', '6:30', '7:20', '3:10', '', 'שבע וחצי'].map((raw) => result(hands, raw)),
    ['correct', 'correct', 'wrong hour', 'wrong minutes', 'wrong', 'retry empty', 'retry clock']);
  const evening = ask('clock', 1170, { hours24: true });
  assert.deepEqual(['19:30', '7:30', '18:30'].map((raw) => result(evening, raw)), ['correct', 'wrong half-day', 'wrong hour']);
  const midnight = ask('clock', 0, { hours24: true });
  assert.deepEqual(['00:00', '0:00', '24:00', '12:00'].map((raw) => result(midnight, raw)), ['correct', 'correct', 'correct', 'wrong half-day']);
  assert.equal(result(ask('clock', 450, { set: true }), ''), 'retry hands');
});

test('names of days and months: slips are forgiven, another name is not', () => {
  const tuesday = ask('weekday', 3);
  assert.deepEqual(['שלישי', 'יום שלישי', 'ביום שלישי', 'ג׳', "ג'", 'שלשי', 'שלישיי', 'שני', 'יום', 'akhah', '3'].map((raw) => result(tuesday, raw)),
    ['correct', 'correct', 'correct', 'correct', 'correct', 'correct', 'near', 'wrong', 'wrong', 'retry keyboard-he', 'retry weekday']);
  const july = ask('month', 7);
  assert.deepEqual(['יולי', 'ביולי', 'חודש יולי', 'יוני', '7'].map((raw) => result(july, raw)), ['correct', 'correct', 'correct', 'wrong', 'retry month']);
  assert.equal(result(ask('month', 6), 'יולי'), 'wrong');
  assert.equal(result(ask('month', 9), 'ספטמר'), 'near');
  // every name is accepted for its own number only
  for (const [unit, names] of [['weekday', WEEKDAYS], ['month', MONTHS]]) {
    names.forEach((name, i) => names.forEach((_, j) => assert.equal(result(ask(unit, j + 1), name), i === j ? 'correct' : 'wrong', `${name} for ${j + 1}`)));
  }
});

test('dates are typed in digits, the day first', () => {
  const day = ask('date', dayOfYear({ day: 5, month: 3 }));
  assert.deepEqual(['5.3', '05.03', '5/3', '5-3', '5.3.2027', '5.3.27', '3.5', '6.3', '5.4', '31.2', '5 במרץ', '5', '45.3', ''].map((raw) => result(day, raw)), [
    'correct', 'correct', 'correct', 'correct', 'correct', 'correct', 'wrong', 'wrong day', 'wrong month', 'wrong no-such-date', 'retry date', 'retry date', 'retry date', 'retry empty',
  ]);
  assert.equal(parseDate('5.3.20277'), null);
});

test('the calendar agrees with the calendar of the computer, on every day of the year', () => {
  for (let n = 1; n <= 365; n++) {
    const real = realDate(n);
    const parts = { day: real.getUTCDate(), month: real.getUTCMonth() + 1 };
    assert.deepEqual(dateParts(n), parts);
    assert.equal(dayOfYear(parts), n);
    assert.equal(FORMATS.weekday(n + 5), WEEKDAYS[real.getUTCDay()], `day ${n}`); // the rule the lessons use
  }
  assert.equal(dateParts(366), null);
  assert.equal(realDate(366).getUTCFullYear(), CALENDAR_YEAR + 1);
  for (let m = 1; m <= 12; m++) assert.equal(firstWeekday(m, CALENDAR_YEAR), new Date(Date.UTC(CALENDAR_YEAR, m - 1, 1)).getUTCDay() + 1);
  assert.deepEqual([daysIn(2), daysIn(2, 2028), daysIn(12)], [28, 29, 31]);
});

test('numbers become clocks, dates and names', () => {
  assert.deepEqual([450, 5, 0, 1440, 1439].map(clockText), ['7:30', '00:05', '00:00', '00:00', '23:59']);
  assert.equal(digitalText(425), '07:05');
  const q = instantiate({
    type: 'time', unit: 'weekday', prompt: '{t:clock} {n:date} {n:day} {d:weekday} {m:month} {n:monthname} {n:dayof} {n:monthof} {x:clock} {t:nothing}',
    vars: [{ name: 't', values: [450] }, { name: 'n', values: [64] }, { name: 'd', values: [8] }, { name: 'm', values: [13] }], answer: 'd - 8',
  });
  assert.equal(q.prompt, '7:30 5.3 5 במרץ ראשון ינואר מרץ 5 3 {x:clock} {t:nothing}');
  assert.equal(answerText(q), 'שבת');
  assert.equal(instantiate({ type: 'time', unit: 'clock', prompt: '', answer: '1440 + 5' }).answer, 5);
});

// Breaks a good time lesson in one way and expects the checker to name the problem.
const broken = (name, file, change, expected) => test(`catches: ${name}`, () => {
  const lesson = readLesson('time', file);
  assert.deepEqual(lessonErrors(lesson), []);
  change(lesson);
  const errors = lessonErrors(lesson);
  assert.ok(errors.some((e) => expected.test(e)), `expected ${expected}, got: ${errors.join(' | ') || 'no errors'}`);
});
const [WEEK, HANDS, CALENDAR] = ['time-01.json', 'time-03.json', 'time-08.json'];
broken('a date that does not exist', CALENDAR, (l) => { l.exam[0].vars[0].max = 370; }, /is not in the year|is not a date/);
broken('a hint with the answer', WEEK, (l) => { l.practice[0].hint = 'זה יום ראשון.'; }, /gives away the answer/);
broken('a clock with no time', HANDS, (l) => { l.practice[1].figure.times = ['7:75']; }, /"7:75" is not a time/);
broken('hands that start on the answer', HANDS, (l) => { l.practice[2].vars[0].max = 12; }, /not 12:00/);
broken('hands between the steps', HANDS, (l) => { l.practice[2].answer = 't + 3'; }, /steps of 5/);
broken('24 hours for a day of the week', WEEK, (l) => { l.practice[0].hours24 = true; }, /only for clock/);
broken('a mark on another page', CALENDAR, (l) => { l.cards[1].figure.marks[0].date = '12.6'; }, /"12.6" is not on the page/);
broken('an unknown format', WEEK, (l) => { l.practice[2].explain = 'יום {d:weekly}'; }, /unknown placeholder/);
broken('a missing clock label', 'time-06.json', (l) => { l.guided[0].figure.labels.pop(); }, /label for every clock/);

test('time lessons: what the pictures show agrees with the answers', () => {
  const rng = seeded(7);
  const counts = { clock: 0, weekday: 0, elapsed: 0, dates: 0 };
  for (const file of lessonFiles('time')) {
    const lesson = readLesson('time', file);
    for (const source of [...lesson.guided, ...lesson.practice, ...lesson.exam]) {
      for (let i = 0; i < 40; i++) {
        const q = instantiate(source, rng);
        const { figure, prompt } = q;
        const where = `${lesson.id}: ${prompt}`;
        // reading a clock: the answer is the time in the picture
        if (figure?.kind === 'clock' && q.type === 'time' && /^(מה השעה בשעון|קרא את השעון|כתוב את השעה שבשעון|כוון את שעון)/.test(prompt)) {
          assert.equal(parseClock(figure.times[0]), q.answer, where);
          counts.clock++;
        }
        // reading a calendar: a marked day has the weekday of the real calendar
        if (figure?.kind === 'calendar' && q.unit === 'weekday' && figure.marks) {
          const { day, month } = parseDate(figure.marks[0].date);
          assert.equal(answerText(q), WEEKDAYS[new Date(Date.UTC(CALENDAR_YEAR, month - 1, day)).getUTCDay()], where);
          counts.weekday++;
        }
        // two times or two dates in the question, and a number as the answer: the real distance between them
        const times = [...prompt.matchAll(/`(\d+:\d\d)`/g)].map((m) => parseClock(m[1]));
        if (q.type === 'math' && times.length === 2) {
          assert.equal(times[1] - times[0], q.answer * (/כמה שעות/.test(prompt) ? 60 : 1), where);
          counts.elapsed++;
        }
        const dates = [...prompt.matchAll(/`(\d+)\.(\d+)`/g)].map((m) => Date.UTC(CALENDAR_YEAR, m[2] - 1, m[1]) / 864e5);
        if (q.type === 'math' && dates.length === 2) {
          assert.equal(dates[1] - dates[0], q.answer, where);
          counts.dates++;
        }
        // sums in the explanations are true
        for (const [, sum, total] of q.explain.matchAll(/`([\d\s×:+-]+) = (\d+)`/g)) {
          const value = Function(`return ${sum.replaceAll('×', '*').replaceAll(':', '/')}`)();
          assert.equal(value, Number(total), `${where} ${q.explain}`);
        }
      }
    }
  }
  assert.ok(Object.values(counts).every((n) => n >= 100), JSON.stringify(counts));
});
