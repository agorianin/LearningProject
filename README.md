# LearningProject

A Hebrew learning game for a 3rd grader: math, Hebrew, English, programming, science, and clocks and dates.
The design and the build order are in [PLAN.md](PLAN.md).

## Run it

You need Node.js 20 or newer. There is nothing to install.

- **IntelliJ IDEA:** choose the `start` run configuration and press Run.
- **Terminal:** `npm start`

Then open http://localhost:4173.

Progress is saved in the browser, separately for each address. Progress made on localhost does not
appear on the published site. To move it, use the backup buttons on the parent screen.

The first person to open the parent screen (הורים) chooses its PIN, so set it before handing the game over.

## Publish it

Every push to `main` is checked and then published to GitHub Pages by `.github/workflows/deploy.yml`.
This needs one setting, once: in the repository, **Settings → Pages → Source → GitHub Actions**.

## Space missions

Passing exams opens missions, and lessons with 3 stars make the ship strong enough for them.
The rules are in section 11 of [PLAN.md](PLAN.md). Two places to change them:

- `js/engine/missions.js`: how many 3-star lessons a mission needs (`LESSONS_PER_WORLD_EXAM`) and the free flights.
- `js/levels.js`: the missions themselves. After a change, `npm test` checks that they can still be won.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Runs the game on this computer |
| `npm test` | Runs the tests |
| `npm run check` | Checks every lesson file |
| `npm run index` | Rebuilds the lesson lists after adding or renaming a lesson |

## Add a lesson

1. Put the file in `content/<subject>/`, for example `content/math/math-02.json`. The format is in `schema/lesson.schema.json`.
2. Run `npm run index`, then `npm run check`.
