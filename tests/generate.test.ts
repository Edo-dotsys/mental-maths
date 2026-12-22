import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/config';
import { createGenerator, makeQuestion, randInt, seededRng } from '../src/engine/generate';
import type { Op } from '../src/engine/types';

const OPS: Op[] = ['add', 'sub', 'mul', 'div'];

describe('randInt', () => {
  it('stays inside the inclusive range and reaches both ends', () => {
    const rng = seededRng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(randInt(rng, [3, 7]));
    expect([...seen].sort()).toEqual([3, 4, 5, 6, 7]);
  });
});

describe('seededRng', () => {
  it('is reproducible for the same seed', () => {
    const a = seededRng(42);
    const b = seededRng(42);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
});

describe('makeQuestion', () => {
  for (const level of LEVELS) {
    for (const op of OPS) {
      it(`level ${level.id} ${op}: correct, whole, non-negative`, () => {
        const rng = seededRng(level.id * 10 + OPS.indexOf(op));
        for (let i = 0; i < 300; i++) {
          const q = makeQuestion(op, level, rng);
          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          const expected = { add: q.a + q.b, sub: q.a - q.b, mul: q.a * q.b, div: q.a / q.b }[op];
          expect(q.answer).toBe(expected);
        }
      });
    }
  }

  it('division uses divisors and quotients from the level', () => {
    const level = LEVELS[2]!;
    const rng = seededRng(7);
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion('div', level, rng);
      expect(q.b).toBeGreaterThanOrEqual(level.div.divisor[0]);
      expect(q.b).toBeLessThanOrEqual(level.div.divisor[1]);
      expect(q.answer).toBeGreaterThanOrEqual(level.div.quotient[0]);
      expect(q.answer).toBeLessThanOrEqual(level.div.quotient[1]);
    }
  });

  it('formats the question text with the operator symbol', () => {
    const q = makeQuestion('mul', LEVELS[0]!, () => 0);
    expect(q.text).toMatch(/^\d+ × \d+$/);
  });
});

describe('createGenerator', () => {
  it('numbers questions from 1 and only uses chosen operations', () => {
    const next = createGenerator({ ops: ['mul', 'div'], level: 2, durationSec: 60 }, seededRng(3));
    for (let i = 1; i <= 50; i++) {
      const q = next();
      expect(q.id).toBe(i);
      expect(['mul', 'div']).toContain(q.op);
    }
  });

  it('never repeats the previous question', () => {
    const next = createGenerator({ ops: ['add'], level: 1, durationSec: 60 }, seededRng(9));
    let prev = next();
    for (let i = 0; i < 500; i++) {
      const q = next();
      expect(q.text).not.toBe(prev.text);
      prev = q;
    }
  });

  it('rejects empty operations', () => {
    expect(() => createGenerator({ ops: [], level: 1, durationSec: 60 })).toThrow();
  });
});
