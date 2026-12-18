# LearningProject

A Hebrew learning game for a 3rd grader: math, Hebrew, English, programming and science.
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
