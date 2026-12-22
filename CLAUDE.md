# CLAUDE.md

Static mental-arithmetic trainer. Vite + TypeScript, no framework, no runtime
dependencies. Deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Commands

- `npm run dev`: dev server
- `npm test`: Vitest, run once
- `npm run build`: `tsc --noEmit` then `vite build` to `dist/`

Before you finish any change, run `npm test` and `npm run build` and make sure both pass.

## Architecture rules

- `src/engine/` is pure logic. It must never touch `document`, `window`,
  `localStorage` or real timers. Randomness (`Rng`) and time (`Now`) are passed in,
  so tests can control them. It may import types and data from `src/config.ts`.
- `src/ui/` renders the screens and calls the engine. It holds no maths.
- `src/main.ts` only switches screens: setup → test → results.
- `src/config.ts` is plain data (levels, presets, time options). To add a level or
  preset, edit it here. `tests/generate.test.ts` checks every level automatically.
- `src/storage.ts` keeps one versioned key in `localStorage`. If you change the
  stored shape, bump `VERSION` and handle the old shape in `migrate()`. Never throw
  on bad stored data; fall back to defaults.

## Tests

- One test file in `tests/` per engine file (`types.ts` has no logic, so no test).
- Use `seededRng(n)` and a fake clock; never rely on `Math.random` or `Date.now`
  in tests.
- `tests/tips.test.ts` checks that every generated question's tip ends with
  `→ <answer>`. Keep that format when adding tips.

## Conventions

- Strict TypeScript (`noUncheckedIndexedAccess` is on).
- Use the symbols `−` (U+2212), `×`, `÷` in displayed maths, not `-`, `*`, `/`.
- `vite.config.ts` uses `base: './'`. Keep asset paths relative so Pages works
  under any repo name.
