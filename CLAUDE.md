# CLAUDE.md

A static mental maths test: six operations, three levels, time and question
limits, and a worked tip for every miss. TypeScript + Vite, no framework, no
runtime dependencies, no server. Deployed to GitHub Pages. The design reference
is `docs/DESIGN.md`.

## Commands

- `npm run dev`: dev server at http://localhost:5173/mental-maths/
- `npm test`: run the tests once
- `npm run build`: type-check, then build to `dist/`

Run `npm test` and `npm run build` before finishing any change.

## Structure

- `src/main.ts`: starts the app, switches screens (setup → test → results)
- `src/config.ts`: presets, levels, time and question options (plain data)
- `src/storage.ts`: settings and history in localStorage, versioned
- `src/engine/`: types, generate, score, session, tips (pure logic)
- `src/ui/`: setup, test, results screens
- `tests/`: one test file per engine file, plus storage

## Rules

- `engine/` never imports from `ui/` or `storage.ts` and never touches the DOM.
  It may import `config.ts`.
- Pass randomness (`Rng`) and time (`Now`) into the engine. In tests, use
  `seededRng(n)` and a fake clock.
- Answers are whole hundredths (2.5 → 250). Never compare answers as floats.
  `2.5` and `2,5` are both accepted.
- Stored data carries a version. To change its shape, bump `VERSION` in
  `storage.ts` and add a step to `migrate()`. Bad data falls back to defaults.
- Every tip is `<label>: <question> = <step> = … = <answer>`; the label has no
  ": ". The tips test checks the value of every step.
- Keyboard and phone: keep focus outlines, 44 px touch targets,
  `inputmode="decimal"`.
- `vite.config.ts` base is `/mental-maths/`; change it if the repo is renamed.
