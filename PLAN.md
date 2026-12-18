# Learning game: plan

A Hebrew, right-to-left learning game for a 3rd grader. Five subjects, typed answers, graded exams.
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

**Loop:** answer correctly → a block breaks and drops ore → ore upgrades his rocket and base → finishing a world lets the rocket fly to the next one.

All art is original (pixel art drawn by the code). The site is public, so it uses no Minecraft names, textures or sounds.

**Screens:** galaxy map, planet (lesson path), lesson, practice, exam, hangar (rocket and base upgrades), parent screen.

**Display:** computer only, 1280 px wide and up. The play area scales from laptops to ultra-wide monitors, with a maximum text width so lines stay readable.

## 2. Structure: worlds of 5 lessons

- 5 lessons + 1 exam = one **world**.
- Launch content is 2 worlds per subject (10 lessons), plus a final exam over all 10.
- Each run of the GitHub Action adds 5 lessons, which is exactly one new world with its own exam. Every second world also gets a bigger exam.

**Unlocking:** all five planets are open from the start. A lesson opens once the previous one is finished. An exam opens after its 5 lessons. The next world opens with an exam grade of 60 or more. The parent screen can unlock anything.

## 3. Lesson flow

1. **Goal:** one sentence on what he will be able to do.
2. **Cards:** 3 to 5 short explanation cards, each with a worked example.
3. **Guided tries:** 3 questions with the hint already visible. No score.
4. **Practice:** 10 questions drawn from a pool of 14.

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

A robot question that needs a loop, a condition or a new command also has a `solution`, the program shown as the answer.

A question or card can also have an optional `figure`: `emoji`, `letters`, `words` (click to hear), `sum`, `column` (written addition and subtraction), `fraction`, `steps` (numbered lines) or `program` (code, a board, or both).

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
   - math answers computed by the code, robot missions solved by the simulator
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
  engine/           question types, answer checking, math parser, robot simulator, scoring
  storage/          save interface + local storage version
  screens/
content/
  subjects.json
  math/  hebrew/  english/  programming/  science/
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
| 2 (workflow written, not live yet) | Publish to GitHub Pages | The live address works |
| 3 (done) | The other 45 lessons, subject by subject | Read through the questions |
| 4 | "Generate lessons" Action, tested with one real run | The first generated pull request |

In phase 1, exams run on the single available lesson per subject, so the exam flow can be tried early.

## 10. Needed from you, and when

| When | What |
|---|---|
| Phase 2 | A public GitHub repository, with Pages set to deploy from GitHub Actions |
| Phase 4 | An Anthropic Console API key saved as a repository secret named `ANTHROPIC_API_KEY` |
| Phase 4 | The repository setting that allows Actions to create pull requests |
| Phase 4 | Possibly installing Node.js on this computer, to test the generator before it runs on GitHub |
