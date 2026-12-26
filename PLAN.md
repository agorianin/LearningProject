# Learning game: plan

A Hebrew, right-to-left learning game for a 3rd grader. Six subjects, typed answers, graded exams.
Static site on GitHub Pages, progress in local storage, new lessons added by a GitHub Action.

## 1. The game

**Setting:** block-built planets in space. Each subject is a planet. Lessons are mining sites on it.

| Subject | Planet | Ore he mines |
|---|---|---|
| Math | כוכב המספרים | Diamond |
| Hebrew | כוכב המילים | Gold |
| English | כוכב ABC | Emerald |
| Programming | כוכב הרובוטים | Energy crystal |
| Science | כוכב המעבדה | Ice crystal |
| Time: clocks and dates | כוכב הזמן | Time stone |

**Loop:** answer correctly → a block breaks and drops ore → ore upgrades his rocket and base → a passed exam opens a space mission → a stronger rocket gets all 3 stars there and opens the next one (section 11).

All art is original (pixel art drawn by the code). The site is public, so it uses no Minecraft names, textures or sounds.

**Screens:** galaxy map, planet (lesson path), lesson, practice, exam, hangar (rocket and base upgrades), mission map, mission briefing, flight, parent screen.

**Display:** computer only, 1280 px wide and up. The play area scales from laptops to ultra-wide monitors, with a maximum text width so lines stay readable.

## 2. Structure: worlds of 5 lessons

- 5 lessons + 1 exam = one **world**.
- Launch content is 2 worlds per subject (10 lessons), plus a final exam over all 10.
- Each run of the GitHub Action adds 5 lessons, which is exactly one new world with its own exam. Every second world also gets a bigger exam.

**Unlocking:** all six planets are open from the start. A lesson opens once the previous one is finished. An exam opens after its 5 lessons. The next world opens with an exam grade of 60 or more. The parent screen can unlock anything.

## 3. Lesson flow

1. **Goal:** one sentence on what he will be able to do.
2. **Cards:** 3 to 5 short explanation cards, each with a worked example.
3. **Guided tries:** 3 questions with the hint already visible. No score.
4. **Practice:** 10 questions drawn from a pool of 14.

He goes through the cards and guided tries in order. A back button returns to the step before, and nothing skips ahead to the practice.

**Practice scoring**

| Result | Points |
|---|---|
| Correct on the first try | 10 |
| Correct after the hint | 6 |
| Answer shown, then he types it himself | 2, and the question returns at the end |

- Stars: 1 for finishing, 2 for 7+ correct on the first try, 3 for 9+.
- Points are never taken away. Repeating a 3-star lesson earns half points.
- Points and ore are saved after every answer. Stars are given only when all the questions are finished.
- Sending the same wrong answer twice in a row, such as a double Enter, costs only one try.

**Exams**

- World exam: 20 questions, 4 per lesson. Final exam: 25 questions.
- Drawn from 6 exam-only questions per lesson, which never appear in practice.
- No hints, one attempt per question, answers reviewed at the end, grade 0 to 100.
- Retakes draw a different mix. The best grade counts, and every attempt is kept.
- An exam gives 2 ore per correct answer, and points for the improvement over his best grade so far.
- The final exam opens after both world exams are passed.
- While a world has fewer than 5 lessons, its exam is a trial (ניסיון): up to 6 questions per lesson and 20 in total, kept apart from real grades, and it never opens the next world.

## 4. Typed answers

| Type | What he does | How it is checked |
|---|---|---|
| `math` | Types a number | Fresh numbers each time, answer computed by the code |
| `time` | Types a time, a date, a day of the week or a month, or moves the hands of a clock | Fresh numbers each time, answer computed by the code |
| `text` | Types a word or short phrase | List of accepted answers |
| `fill` | Completes a missing word or letter | List of accepted answers |
| `listen` | Hears an English letter or word and types it | List of accepted answers, browser speech |
| `robot` | Types commands that move a robot on a grid | Simulator runs them, so any working route is accepted |
| `choice` | Picks an option | At most 2 of the 20 questions in a lesson |

**Checking rules**

- Extra spaces, niqqud, punctuation and quote styles are ignored. When the answer is itself a punctuation mark, the mark counts.
- `strict` spelling in Hebrew and English lessons. Elsewhere, a near miss is accepted and the correct spelling is shown.
- Wrong keyboard language is detected (for example `akuo` instead of `שלום`). He is told to switch, and it does not count as a mistake.
- Robot programs can use `חזור N ... סוף`, `אם פנוי/חסום <כיוון> ... אחרת ... סוף`, and his own commands: `פקודה <שם> ... סוף`.
- A time can be typed as `7:30`, `07:30`, `7.30` or `730`. A clock with hands does not tell morning from evening, so `7:30` and `19:30` both pass, unless the question asks for the 24-hour clock.
- A date is typed in digits, the day first: `5.3` or `5/3`. The names of days and months may have one small spelling slip.
- A wrong time or date says which half is right ("the minutes are right, check the hour").
- Equations, English and code always display left to right inside the Hebrew page. Division uses the `:` sign, as in Israeli schools.

## 5. Topics for the first 10 lessons

### Math (חשבון)

| World 1 | World 2 |
|---|---|
| 1. לוח הכפל: 2, 5, 10 | 6. מספרים עד 10,000 |
| 2. לוח הכפל: 3, 4, 6 | 7. חיבור וחיסור במאונך |
| 3. לוח הכפל: 7, 8, 9 | 8. סדר פעולות החשבון |
| 4. חילוק: הפעולה ההפוכה לכפל | 9. בעיות מילוליות |
| 5. חילוק עם שארית | 10. שברים: חצי, שליש, רבע |

### Hebrew (עברית)

| World 1 | World 2 |
|---|---|
| 1. זכר ונקבה, יחיד ורבים | 6. אותיות שנשמעות דומה (א/ה/ע, ט/ת, כ/ק) |
| 2. עבר, הווה, עתיד | 7. אותיות סופיות ואותיות שימוש |
| 3. שורש ומשפחות מילים | 8. המשפט וסימני הפיסוק |
| 4. שם תואר והתאמה לשם העצם | 9. הבנת הנקרא: סיפור |
| 5. מילים נרדפות והפכים | 10. הבנת הנקרא: טקסט מידע |

### English (אנגלית), starting from ABC

| World 1 | World 2 |
|---|---|
| 1. Letters A to E | 6. Capital and small letters, ABC order |
| 2. Letters F to J | 7. First words: cat, dog, sun |
| 3. Letters K to O | 8. Numbers 1 to 10 |
| 4. Letters P to T | 9. Colors |
| 5. Letters U to Z | 10. Animals, and "This is a..." |

### Programming (תכנות): logic and algorithms

| World 1 | World 2 |
|---|---|
| 1. רצף פקודות | 6. תנאים: אם... אז... |
| 2. כיוונים על לוח | 7. משתנים: קופסה עם ערך |
| 3. מצא את הבאג | 8. וגם, או, לא |
| 4. לולאות: חזור 4 פעמים | 9. פונקציות: פקודה משלי |
| 5. דפוסים וסדרות | 10. משימה מסכמת |

### Science (מדעים)

| World 1 | World 2 |
|---|---|
| 1. חי, צומח ודומם | 6. מחזור המים |
| 2. קבוצות בעלי חיים | 7. גוף האדם והחושים |
| 3. צמחים: חלקים ותנאי גידול | 8. מערכת השמש |
| 4. שרשרת מזון | 9. יום ולילה, עונות השנה |
| 5. מצבי צבירה | 10. מגנטים וכוחות |

### Time (שעון ותאריך)

| World 1: the clock | World 2: the calendar |
|---|---|
| 1. ימי השבוע | 6. כמה זמן עבר? |
| 2. שעה, דקה ושנייה | 7. החודשים והשנה |
| 3. שעון מחוגים: שעות וחצאים | 8. קוראים בלוח שנה |
| 4. דקות, רבע ורבע ל... | 9. כמה ימים בין שני תאריכים? |
| 5. שעון דיגיטלי ו-24 שעות | 10. שנים, עשורים וגילים |

The week starts on Sunday, and dates are Gregorian and written day first, as in Israel. Every calendar in the lessons shows 2027 (`CALENDAR_YEAR` in `js/engine/time.js`). Lessons that say on which weekday a date falls depend on that year.

## 6. Lesson file format

One JSON file per lesson, for example `content/math/math-04.json`. Shortened here:

```json
{
  "id": "math-04",
  "subject": "math",
  "world": 1,
  "order": 4,
  "title": "חילוק: הפעולה ההפוכה לכפל",
  "topics": ["division", "division-as-inverse-of-multiplication"],
  "difficulty": 2,
  "goal": "תדע לפתור תרגילי חילוק בעזרת לוח הכפל",
  "cards": [
    {
      "title": "כפל וחילוק הם חברים",
      "text": "אם 3 × 4 = 12, אז 12 : 4 = 3",
      "example": "20 : 5 = 4, כי 4 × 5 = 20"
    }
  ],
  "guided": [],
  "practice": [
    {
      "type": "math",
      "prompt": "כמה זה {a} : {b}?",
      "vars": [
        { "name": "b", "min": 2, "max": 9 },
        { "name": "q", "min": 2, "max": 9 }
      ],
      "derived": [{ "name": "a", "expr": "b * q" }],
      "answer": "q",
      "hint": "איזה מספר כפול {b} נותן {a}?",
      "explain": "{q} × {b} = {a}, לכן {a} : {b} = {q}"
    }
  ],
  "exam": []
}
```

Other question types:

```json
{ "type": "text", "prompt": "מה ההפך של \"גבוה\"?", "accept": ["נמוך"], "spelling": "strict", "hint": "...", "explain": "..." }
{ "type": "robot", "prompt": "הבא את הרובוט אל היהלום", "grid": ["S..", "#.D"], "maxCommands": 3, "hint": "...", "explain": "..." }
```

A `time` question works like a `math` question, and its answer is one number: minutes after midnight for a clock (450 is 7:30), the day of the year for a date (64 is 5.3), 1 to 7 for a weekday, 1 to 12 for a month. In the texts, `{t:clock}`, `{n:date}`, `{n:day}`, `{w:weekday}` and `{m:month}` write such a number as 7:30, 5.3, 5 במרץ, שלישי and מרץ. With `"set": true` he moves the hands of a clock instead of typing.

```json
{ "type": "time", "unit": "clock", "prompt": "עכשיו `{t:clock}`. מה תהיה השעה בעוד {k} דקות?", "vars": [{ "name": "t", "values": [450, 505] }, { "name": "k", "values": [10, 15] }], "answer": "t + k", "hint": "...", "explain": "..." }
```

A robot question that needs a loop, a condition or a new command also has a `solution`, the program shown as the answer.

A question or card can also have an optional `figure`: `emoji`, `letters`, `words` (click to hear), `sum`, `column` (written addition and subtraction), `fraction`, `steps` (numbered lines), `program` (code, a board, or both), `clock` (hands, digital or both) or `calendar` (one or two months, with marked days).

Reading lessons have `passages`. A question names one by its id, and the text appears beside it, in practice and in exams.

Titles are plain text. In other texts, `**bold**` works, and math, English and code go inside backticks. The full format is in `schema/lesson.schema.json`, and `npm run check` enforces it together with the rules in `tools/lesson-rules.mjs`.

Math expressions are read by a small built-in parser, never by `eval`.

## 7. GitHub Action: "Generate lessons"

Started by hand from the repository's Actions tab. Inputs: a subject dropdown, and an optional notes field ("more word problems").

1. **Collect:** read every lesson in that subject and list topics, vocabulary, difficulty and existing questions.
2. **Choose topics:** Claude proposes 5 new topics that continue from there without repeating.
3. **Write:** one request per lesson, with output constrained to the lesson format.
4. **Check automatically:**
   - structure, question counts, and no duplicates of existing questions
   - math and time answers computed by the code, robot missions solved by the simulator
   - a second Claude request answers the `text`, `fill` and `choice` questions without seeing the answer key, and mismatches are rewritten once
5. **Open a pull request** with all questions and answers in a readable table, flagging anything still in doubt.
6. **You review and merge.** Merging publishes the lessons.

Details:

- Model: `claude-opus-5-5` ($4 per million input tokens, $20 per million output tokens as of November 2026). Estimated cost: $1 to $3 per run of 5 lessons. Actual usage is printed at the end of each run.
- The run stops if a generated-lessons pull request for that subject is still open, so two runs cannot create the same world.
- Only people with write access to the repository can start it. The API key is never in the code or the site.
- Checks run inside this workflow, because a pull request opened by an Action does not trigger other workflows by default.

## 8. Technical design

Plain HTML, CSS and JavaScript modules. No framework and no build step, so what is in the repository is what runs.

```text
index.html
css/
js/
  app.js            screens and navigation
  engine/           question types, answer checking, math parser, clock and calendar, robot simulator, scoring,
                    mission rules (missions.js) and the flight itself (flight.js)
  levels.js         the missions, as lists of waves
  upgrades.js       ship parts and base buildings
  storage/          save interface + local storage version
  screens/
  ui/
content/
  subjects.json
  math/  hebrew/  english/  programming/  science/  time/
schema/lesson.schema.json
tools/
  validate.mjs      checks every lesson file
  generate.mjs      used by the Action
  prompts/
.github/workflows/
  deploy.yml        validate, then publish to Pages
  generate-lessons.yml
```

**Saving:** one versioned save object under its own key, stored per player ID from day one. That makes several profiles a small change later. All reads and writes go through one interface, so Firebase can replace or join local storage without touching the game.

**Parent screen** (behind a PIN you choose): grades and attempts, points per subject, questions he got wrong most, unlock controls, backup export and import.

**Privacy:** no name or personal details in the repository. His nickname is typed into the game and stays in the browser.

## 9. Build order

| Phase | What gets built | You check |
|---|---|---|
| 1 (done) | Full game with 1 lesson per subject, exam mode, saving, parent screen, lesson checker | He plays it. Is it fun, clear, and the right difficulty? |
| 2 (done) | Publish to GitHub Pages | The live address works |
| 3 (done) | The other 45 lessons, subject by subject | Read through the questions |
| 4 (later) | "Generate lessons" Action, tested with one real run | The first generated pull request |
| 5 (done) | Space missions: ship parts with levels, fuel, mission map, levels 1 to 5 with the first boss | He plays it. Is it fun, and is 3 stars reachable but not free? |
| 5b (done) | A sixth planet: time, with clocks and calendars | Read through the questions, and he plays them |
| 6 (after his feedback) | Levels 6 to 18 with more bosses, tuned by what we learn in phase 5, and automatic levels for later lessons | He plays on |

In phase 1, exams run on the single available lesson per subject, so the exam flow can be tried early.

## 10. Needed from you, and when

| When | What |
|---|---|
| Phase 2 | A public GitHub repository, with Pages set to deploy from GitHub Actions |
| Phase 4 | An Anthropic Console API key saved as a repository secret named `ANTHROPIC_API_KEY` |
| Phase 4 | The repository setting that allows Actions to create pull requests |
| Phase 4 | Possibly installing Node.js on this computer, to test the generator before it runs on GitHub |

## 11. Space missions

Levels 1 to 5 are built (phase 5). Levels 6 to 18 come in phase 6.

**Purpose of the ship:** robot pirates put out the beacons between the planets. In each mission he flies out and lights one again. The beacons he has lit shine on the mission map.

**The game:** the ship flies up the screen through meteors and robot pirates. Arrow keys fly, space shoots, Esc pauses. A level takes about 1.5 to 2 minutes. There are no school questions inside it: the lessons are what makes the ship strong.

### How it connects to learning

| He does | He gets |
|---|---|
| Improves in a practice or an exam | Fuel for flights (see below) |
| Gets 3 stars in a lesson | The right to one more level of that planet's ship part |
| Mines ore | Pays for that part level (20 ore) |
| Passes an exam (60 or more) | One more mission can open |

### Fuel: only for improvement

| Improvement | Fuel |
|---|---|
| Each star he earns in a lesson for the first time | 1 flight, so up to 3 per lesson |
| Each grade mark he reaches in an exam for the first time: 60, 70, 80, 90, 100 | 1 flight, so up to 5 per exam |
| Repeating a lesson or an exam without a better result | Nothing |

- Doing badly on purpose does not pay: 3 stars at once give the same 3 flights as 1 star, then 2, then 3.
- One flight costs 1 fuel, also when it fails. A flight that earns a new mission star gives its fuel back, because that is improvement too.
- He starts with 4 flights. Stars and grades from before the missions existed do not give fuel.
- Today's lessons and exams hold 270 flights in total (180 from lessons, 90 from exams).
- **Never stuck:** while any lesson is below 3 stars or any exam is not passed, there is fuel to earn. Once every lesson has 3 stars and every exam is passed, he gets 3 free flights a day, so he can still finish the last missions.

### Ship parts

Each planet improves one part. A part can have as many levels as the planet has lessons with 3 stars, so 10 levels today.

| Part | Planet | Every level gives |
|---|---|---|
| Engine | Math | A faster ship |
| Wings | Hebrew | Stronger side cannons |
| Antenna | English | Repair kits are pulled in from further away |
| Co-pilot robot | Programming | It shoots by itself, more often |
| Nose | Science | A bigger shield |
| Space clock | Time | Pirates and rocks move a little slower |

**Ship strength** is the sum of all part levels, 60 at most today. Strength also adds firepower and hull, so a ship built mostly on one planet can win too.

A 3-star lesson always earns at least 27 ore, so it pays for its own part level. The base buildings stay as they are.

### Opening a level

Level N opens when both are true:

1. He has passed N exams, from any planets, in any order. Exams he has already passed count.
2. He has 3 stars in level N - 1.

One passed exam is worth exactly one level. With 12 world exams and 6 final exams there are 18 levels.

### Stars in a level

| Star | For |
|---|---|
| 1 | Reaching the beacon |
| 2 | Reaching it with at least half of the shield left |
| 3 | Breaking the armour around the beacon's core, which only works at the ship strength the level asks for |

- Each star is kept once he has earned it, so they can come from different flights.
- Before take-off he sees his strength, the strength needed, and which lessons to improve.
- Strength needed: every lesson of each world exam, so 5 more per world exam. A final exam has no new lessons, so every third level asks for nothing extra.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Strength | 5 | 10 | 10 | 15 | 20 | 20 | 25 | 30 | 30 | 35 | 40 | 40 | 45 | 50 | 50 | 55 | 60 | 60 |

Whatever order he takes the exams in, he has already finished enough lessons to reach the strength his next level asks for.

### Keeping it fair

- **Lessons are never blocked by the missions.** New worlds still open by exams only.
- After every 3 failed flights in a row in a level he gets 4 more shield points there, up to 12, so fast fingers are never what stops him.
- A boss that he cannot beat gives up and leaves after 75 seconds, so the beacon can always be reached.
- Steering matters: more than half of the rocks come from the side, straight at the ship, so standing still and shooting does not work.
- Missions give no points and no ore, so they cannot replace lessons.
- The 5 lessons per world exam is one number (`LESSONS_PER_WORLD_EXAM` in `js/engine/missions.js`), so it is easy to lower if a hard lesson gets him stuck. The "open everything" switch in the parent screen opens the missions too.

### Levels

Three areas of 5 levels: a meteor belt, the pirates' space and a dark nebula. Levels 5, 10 and 15 have a boss. Levels 16 and up, for the time planet and any new lessons, are built automatically by the same rules, each harder than the last. Another game can later be added to the same list, and the next passed exam then opens it.

### Technical notes

- The flight rules are plain code without graphics, like the lesson engine, so they can be tested without a browser.
- An automatic pilot plays every level in the tests, with different mixes of parts, once as a good player and once as a slow one. The tests check that 3 stars are reachable at the needed strength, impossible below it, and not possible by just standing still.
- **His progress stays.** Points, stars, grades, ore and buildings do not change. Ship parts he already bought stay on the ship as level 1, and work as soon as that planet has a lesson with 3 stars. The game keeps a copy of the old save before changing it, and backup files from the current version still load.
- The parent screen also shows mission progress and fuel.
