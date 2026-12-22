import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/config';
import { makeQuestion, seededRng } from '../src/engine/generate';
import { tipFor } from '../src/engine/tips';
import type { Op, Question } from '../src/engine/types';

const SYMBOL: Record<Op, string> = { add: '+', sub: '−', mul: '×', div: '÷' };
const ANSWER: Record<Op, (a: number, b: number) => number> = {
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  div: (a, b) => a / b,
};

const q = (op: Op, a: number, b: number): Question => ({
  id: 1,
  op,
  a,
  b,
  answer: ANSWER[op](a, b),
  text: `${a} ${SYMBOL[op]} ${b}`,
});

describe('tipFor', () => {
  it.each([
    // addition
    [q('add', 47, 29), /Round 29 up to 30/],
    [q('add', 16, 9), /Round 9 up to 10: 16 \+ 10 = 26/],
    [q('add', 34, 25), /Tens first/],
    [q('add', 7, 6), /Make ten: 7 \+ 3 = 10/],
    [q('add', 3, 2), /Count on 2 from 3/],
    // subtraction
    [q('sub', 83, 29), /Subtract 30 instead/],
    [q('sub', 9, 8), /Count up/],
    [q('sub', 75, 32), /Tens, then units/],
    [q('sub', 43, 7), /Bridge through ten: 43 − 3 = 40/],
    [q('sub', 40, 3), /Take from the ten/],
    // multiplication
    [q('mul', 35, 35), /Squares ending in 5: 3 × 4 = 12/],
    [q('mul', 43, 11), /add the digits 4 \+ 3 = 7/],
    [q('mul', 7, 11), /write the digit twice/],
    [q('mul', 14, 5), /× 10 then halve/],
    [q('mul', 9, 23), /× 10 minus one lot/],
    [q('mul', 25, 16), /× 100 then ÷ 4/],
    [q('mul', 4, 17), /double, double/],
    [q('mul', 8, 13), /double three times/],
    [q('mul', 12, 7), /× 10 plus × 2/],
    [q('mul', 23, 7), /Split 23 into 20 \+ 3/],
    [q('mul', 7, 6), /Start from × 5/],
    [q('mul', 3, 3), /Double and add/],
    // division
    [q('div', 84, 4), /halve, halve/],
    [q('div', 120, 8), /halve three times/],
    [q('div', 85, 5), /× 2 then ÷ 10/],
    [q('div', 84, 7), /Split 84 into 70 \+ 14/],
    [q('div', 56, 7), /Turn it round/],
  ])('%#: %o', (question, pattern) => {
    expect(tipFor(question)).toMatch(pattern);
  });

  it('always states the correct answer, for every generated question', () => {
    const ops: Op[] = ['add', 'sub', 'mul', 'div'];
    const rng = seededRng(123);
    for (const level of LEVELS) {
      for (const op of ops) {
        for (let i = 0; i < 200; i++) {
          const question = makeQuestion(op, level, rng);
          const tip = tipFor(question);
          expect(tip, `${question.text}: ${tip}`).toContain(`→ ${question.answer}`);
          expect(tip, `${question.text}: ${tip}`).not.toMatch(/-\d|NaN|undefined|\d\.\d/);
        }
      }
    }
  });
});
