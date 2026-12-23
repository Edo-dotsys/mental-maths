import { describe, expect, it } from 'vitest';
import { LEVELS, OPS } from '../src/config';
import { makeQuestion, seededRng } from '../src/engine/generate';
import { formatNumber } from '../src/engine/score';
import { tipFor } from '../src/engine/tips';
import type { Op, Question } from '../src/engine/types';

/** Builds a question the way generate.ts does, for hand-picked numbers. */
function q(op: Op, a: number, b: number): Question {
  const make = {
    add: () => [(a + b) * 100, `${a} + ${b}`],
    sub: () => [(a - b) * 100, `${a} − ${b}`],
    mul: () => [a * b * 100, `${a} × ${b}`],
    div: () => [(a * 100) / b, `${a} ÷ ${b}`],
    pct: () => [a * b, `${a}% of ${b}`],
    sq: () => (b === 2 ? [a * a * 100, `${a}²`] : [Math.sqrt(a) * 100, `√${a}`]),
  }[op]();
  return { id: 1, op, a, b, answer: make[0] as number, text: make[1] as string };
}

/** Evaluates one step of a tip, e.g. "33 × 100 − 33", "15% of 80", "√169". Test-only. */
function evaluate(step: string): number {
  const num = String.raw`\d+(?:\.\d+)?`;
  const js = step
    .replace(new RegExp(`√(${num})`, 'g'), 'Math.sqrt($1)')
    .replace(new RegExp(`(${num})²`, 'g'), '($1**2)')
    .replace(new RegExp(`(${num})% of (${num})`, 'g'), '($1*$2/100)')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');
  if (!/^[\d\s.+\-*/()Mathsqrt]+$/.test(js)) throw new Error(`Cannot evaluate step: ${step}`);
  return Function(`return (${js})`)() as number;
}

/** Every step after the label must equal the answer. */
function checkChain(question: Question): void {
  const t = tipFor(question);
  const ans = formatNumber(question.answer);
  expect(t, `${question.text}: ${t}`).toMatch(new RegExp(` = ${ans.replace('.', '\\.')}$`));
  const steps = t.slice(t.lastIndexOf(': ') + 2).split(' = ');
  expect(steps[0], t).toBe(question.text);
  for (const step of steps) {
    expect(evaluate(step), `"${step}" in ${t}`).toBeCloseTo(question.answer / 100, 9);
  }
}

describe('tipFor', () => {
  it('gives the example from the brief', () => {
    expect(tipFor(q('mul', 33, 99))).toBe('Round 99 up to 100: 33 × 99 = 33 × 100 − 33 = 3300 − 33 = 3267');
  });

  it.each([
    // addition
    [q('add', 47, 29), 'Round 29 up to 30: 47 + 29 = 47 + 30 − 1 = 77 − 1 = 76'],
    [q('add', 99, 45), 'Round 99 up to 100: 99 + 45 = 45 + 100 − 1 = 145 − 1 = 144'],
    [q('add', 34, 25), 'Split 25 into 20 + 5: 34 + 25 = 34 + 20 + 5 = 54 + 5 = 59'],
    [q('add', 7, 6), 'Make ten first: 7 + 6 = 7 + 3 + 3 = 10 + 3 = 13'],
    [q('add', 3, 2), 'Count on 2 from 3: 3 + 2 = 5'],
    [q('add', 456, 297), 'Round 297 up to 300: 456 + 297 = 456 + 300 − 3 = 756 − 3 = 753'],
    // subtraction
    [q('sub', 83, 29), 'Take away 30, then add back 1: 83 − 29 = 83 − 30 + 1 = 53 + 1 = 54'],
    [q('sub', 503, 497), 'Count up from 497 to 500, then to 503: 503 − 497 = 3 + 3 = 6'],
    [q('sub', 75, 32), 'Split 32 into 30 + 2: 75 − 32 = 75 − 30 − 2 = 45 − 2 = 43'],
    [q('sub', 43, 7), 'Go back to the ten first: 43 − 7 = 43 − 3 − 4 = 40 − 4 = 36'],
    [q('sub', 40, 3), 'Take it from ten: 40 − 3 = 30 + (10 − 3) = 30 + 7 = 37'],
    // multiplication
    [q('mul', 35, 35), 'Ends in 5, so 3 × 4 = 12, then write 25: 35 × 35 = 1225'],
    [q('mul', 43, 11), '× 11 is × 10 plus one more: 43 × 11 = 43 × 10 + 43 = 430 + 43 = 473'],
    [q('mul', 16, 25), '× 25 is × 100 ÷ 4: 16 × 25 = 16 × 100 ÷ 4 = 1600 ÷ 4 = 400'],
    [q('mul', 14, 5), '× 5 is × 10 ÷ 2: 14 × 5 = 14 × 10 ÷ 2 = 140 ÷ 2 = 70'],
    [q('mul', 7, 9), 'Round 9 up to 10: 7 × 9 = 7 × 10 − 7 = 70 − 7 = 63'],
    [q('mul', 8, 13), 'Double three times: 8 × 13 = 13 × 2 × 2 × 2 = 26 × 2 × 2 = 52 × 2 = 104'],
    [q('mul', 18, 7), 'Round 18 up to 20: 18 × 7 = 7 × 20 − 7 × 2 = 140 − 14 = 126'],
    [q('mul', 101, 7), 'Split 101 into 100 + 1: 101 × 7 = 7 × 100 + 7 = 700 + 7 = 707'],
    [q('mul', 23, 7), 'Split 23 into 20 + 3: 23 × 7 = 20 × 7 + 3 × 7 = 140 + 21 = 161'],
    [q('mul', 7, 6), 'Start from × 5: 7 × 6 = 6 × 5 + 6 × 2 = 30 + 12 = 42'],
    // division
    [q('div', 7, 2), 'Halve it: 7 ÷ 2 = 3.5'],
    [q('div', 45, 4), 'Halve, then halve again: 45 ÷ 4 = 45 ÷ 2 ÷ 2 = 22.5 ÷ 2 = 11.25'],
    [q('div', 84, 7), 'Split 84 into 70 + 14: 84 ÷ 7 = 70 ÷ 7 + 14 ÷ 7 = 10 + 2 = 12'],
    [q('div', 75, 6), '6 × 12 = 72, with 3 left over: 75 ÷ 6 = 72 ÷ 6 + 3 ÷ 6 = 12 + 0.5 = 12.5'],
    [q('div', 56, 7), 'Because 7 × 8 = 56: 56 ÷ 7 = 8'],
    // percentages
    [q('pct', 15, 80), '10% of 80 is 8 and 1% is 0.8: 15% of 80 = 1 × 8 + 5 × 0.8 = 8 + 4 = 12'],
    [q('pct', 75, 60), '75% is 50% + 25%: 75% of 60 = 30 + 15 = 45'],
    [q('pct', 39, 410), '10% of 410 is 41 and 1% is 4.1: 39% of 410 = 4 × 41 − 4.1 = 164 − 4.1 = 159.9'],
    [q('pct', 37, 50), 'Swap them: 37% of 50 is 50% of 37: 37% of 50 = 50% of 37 = 18.5'],
    // squares and roots
    [q('sq', 13, 2), 'Use (10 + 3)²: 13² = 10² + 2 × 10 × 3 + 3² = 100 + 60 + 9 = 169'],
    [q('sq', 29, 2), 'Use (30 − 1)²: 29² = 30² − 2 × 30 × 1 + 1² = 900 − 60 + 1 = 841'],
    [q('sq', 65, 2), 'Ends in 5, so 6 × 7 = 42, then write 25: 65² = 4225'],
    [q('sq', 169, 0.5), '169 is between 10² = 100 and 20² = 400 and ends in 9, so try 13 or 17; 13 × 13 = 169: √169 = 13'],
  ])('%#: %s', (question, expected) => {
    expect(tipFor(question)).toBe(expected);
    checkChain(question);
  });

  it('ends in the correct answer, with every step correct, for every generated question', () => {
    const rng = seededRng(123);
    for (const level of LEVELS) {
      for (const op of OPS) {
        for (let i = 0; i < 400; i++) checkChain(makeQuestion(op, level, rng));
      }
    }
  });
});
