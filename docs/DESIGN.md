# Mental Maths: design

This is the reference for the app's behaviour. If code and this file disagree,
fix one of them.

## Operations

| Operation       | Shown as        | Notes                                            |
| --------------- | --------------- | ------------------------------------------------ |
| Addition        | `47 + 29`       |                                                  |
| Subtraction     | `83 − 29`       | Never negative                                   |
| Multiplication  | `33 × 99`       |                                                  |
| Division        | `7 ÷ 2`         | Always exact; decimal answers (.25, .5, .75) at Hard only |
| Percentages     | `15% of 80`     | Answers have at most 2 decimals                  |
| Squares & roots | `13²` or `√169` | Half squares, half roots                         |

## Levels

| Operation       | Easy                     | Medium                                | Hard                                            |
| --------------- | ------------------------ | ------------------------------------- | ----------------------------------------------- |
| + and −         | 1–20                     | 10–99                                 | 100–999                                         |
| ×               | 2–10 × 2–10              | 11–25 × 2–12                          | 11–99 × 2–12; one in four uses × 25, 99 or 101  |
| ÷               | divisor 2–10, answer 1–10 | divisor 2–12, answer 2–25            | divisor 2–20, answer 2–30, may end .25/.5/.75   |
| %               | 10% or 50% of 10–200 (steps of 10) | 5, 10, 20, 25, 50 or 75% of 20–200 (steps of 20) | 1–99% of 20–500 (steps of 10) |
| x² and √        | 1–12                     | 1–20                                  | 1–30, plus 35, 45, … 95                         |

## Test options

- **Time:** 1 min, 2 min, 5 min or no limit.
- **Questions:** 10, 20, 50 or no limit.
- At least one limit must be set. The test ends at whichever comes first.

## Presets

| Preset       | Operations | Level  | Limit                  |
| ------------ | ---------- | ------ | ---------------------- |
| Warm-up      | + −        | Easy   | 1 min                  |
| Times tables | × ÷        | Easy   | 20 questions           |
| Daily mix    | all six    | Medium | 2 min (default)        |
| Exam drill   | all six    | Hard   | 50 questions or 5 min  |

## During a test

- One large question, an answer box below it.
- **Enter** submits. Enter on an empty box skips. **Esc** ends the test.
- A progress bar: time left if timed, otherwise questions done.
- A counter: `7 / 20` with a question limit, otherwise the number answered.
- A short green or red flash after each answer. Correct answers are shown only
  on the results screen.
- The same question never appears twice in a row.

## Answers

- `2.5` and `2,5` both mean two and a half. A comma is always a decimal point,
  so there are no thousands separators.
- Spaces are ignored. `-` and `−` are both minus signs. `02.50` equals `2.5`.
- Anything else (letters, two decimal points) counts as a wrong answer.
- Numbers are compared exactly, as decimal text or whole hundredths, never as
  floating-point values.

## Scoring and results

- 1 point per correct answer. Wrong and skipped answers score 0; no penalty.
- The question on screen when time runs out is not counted.
- Results show: correct count, answered count, accuracy, correct answers per
  minute, average time per answer, a breakdown by operation, and every miss
  with its correct answer, what was typed, and a tip.
- Best score for the same settings is shown; beating it shows "New best!".

## Tips

- Rule-based, no AI. One tip per missed question, using its own numbers.
- Each tip is a short label, then a chain of equalities ending in the answer:
  `Round 99 up to 100: 33 × 99 = 33 × 100 − 33 = 3300 − 33 = 3267`.
- Every operation has shortcuts plus a general method when none fits.

## Storage

- One `localStorage` key, `mental-maths`, holding
  `{ version, settings, history }`. History keeps the last 100 results.
- Empty, blocked, damaged or unknown data: use defaults and keep working.
- Older versions are migrated, not discarded.

## Look, keyboard and phone

- One centred column, light and dark themes following the system.
- Everything works from the keyboard, with a visible focus outline.
- Phones get a decimal keypad, touch targets of at least 44 px, and no
  horizontal scrolling.
