# Mental Maths

A timed mental arithmetic test that runs in the browser. Choose operations, a
level and a limit, answer as many questions as you can, then see your score,
speed and a worked shortcut for every question you missed.

- Six operations: addition, subtraction, multiplication, division,
  percentages, squares and roots
- Three levels, four presets, time and question limits
- Answers like `2.5` or `2,5`
- Works with a keyboard and on a phone
- Settings and history stay in your browser (localStorage); nothing is sent
  anywhere

The full design is in [docs/DESIGN.md](docs/DESIGN.md).

## Run locally

Requires Node 22.12 or later.

```sh
npm install
npm run dev        # http://localhost:5173/mental-maths/
```

| Command              | What it does                     |
| -------------------- | -------------------------------- |
| `npm run dev`        | Dev server with live reload      |
| `npm test`           | Run the tests once               |
| `npm run test:watch` | Re-run tests on every change     |
| `npm run typecheck`  | Type-check only                  |
| `npm run build`      | Type-check and build to `dist/`  |
| `npm run preview`    | Serve the built `dist/` locally  |

## Project layout

```
src/
  main.ts          starts the app, switches screens
  config.ts        presets, levels, time and question options
  storage.ts       settings and history in localStorage (versioned)
  style.css
  engine/          pure logic, never touches the page
    types.ts         shared types
    generate.ts      creates questions
    score.ts         reads and marks answers, calculates results
    session.ts       runs one test: limits, current question, log
    tips.ts          shortcut for a missed question
  ui/
    setup.ts         choose settings
    test.ts          question, input, countdown
    results.ts       score, speed, misses, tips
tests/             one file per engine file, plus storage
docs/DESIGN.md     the design reference
```

## Deployment

`.github/workflows/deploy.yml` runs on GitHub's machines:

- **Push to `main`:** `npm ci`, tests, build, then publish `dist/` to GitHub
  Pages. A failing test or build stops it, and the live site stays as it was.
- **Pull request:** tests and build only, nothing is published.

The site is served at `https://<user>.github.io/mental-maths/`. The Vite `base`
path is `/mental-maths/`, so a renamed repo needs that setting changed too.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub
Actions**.
