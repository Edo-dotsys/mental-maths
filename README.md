# Mental Maths

A static web app for timed mental arithmetic practice. Pick operations, a level and a
time limit, answer as many questions as you can, then see your score, speed and a
worked shortcut for every question you missed.

Runs entirely in the browser. Settings and history are kept in `localStorage`.

## Run locally

Requires Node 22.12 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

| Command             | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Dev server with hot reload            |
| `npm test`          | Run the unit tests once               |
| `npm run test:watch`| Re-run tests on change                |
| `npm run typecheck` | Type-check without building           |
| `npm run build`     | Type-check and build to `dist/`       |
| `npm run preview`   | Serve the built `dist/` locally       |

## Project layout

```
src/
  main.ts          starts the app, switches screens
  config.ts        presets, levels, time options
  storage.ts       saves settings and history (versioned)
  engine/          pure maths, never touches the page
    types.ts         Question, Answer, Settings, Result
    generate.ts      creates questions
    score.ts         marks answers, calculates results
    session.ts       runs one test: timer, current question, log
    tips.ts          shortcut for each missed question
  ui/
    setup.ts         choose settings
    test.ts          question, input, countdown
    results.ts       score, speed, misses, tips
tests/             one test file per engine file
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: install, test, build, and
publish `dist/` to GitHub Pages. Pull requests are tested and built but not published.

One-time setup on GitHub: **Settings → Pages → Build and deployment → Source:
GitHub Actions**.

The site is then live at `https://<user>.github.io/<repo>/`. The build uses relative
asset paths, so it works under any repo name.
