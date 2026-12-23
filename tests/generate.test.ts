import { describe, expect, it } from 'vitest';
import { LEVELS, OPS } from '../src/config';
import { createGenerator, makeQuestion, randInt, seededRng } from '../src/engine/generate';
import type { Question } from '../src/engine/types';

/** Checks a question's answer with integer arithmetic only. */
function answerIsRight(q: Question): boolean {
  switch (q.op) {
    case 'add':
      return q.answer === (q.a + q.b) * 100;
    case 'sub':
      return q.answer === (q.a - q.b) * 100;
    case 'mul':
      return q.answer === q.a * q.b * 100;
    case 'div':
      return q.answer * q.b === q.a * 100;
    case 'pct':
      return q.answer === q.a * q.b;
    case 'sq':
      return q.b === 2
        ? q.answer === q.a * q.a * 100
        : q.answer % 100 === 0 && (q.answer / 100) ** 2 === q.a;
  }
}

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
      it(`${level.name} ${op}: correct, whole operands, non-negative`, () => {
        const rng = seededRng(level.id * 10 + OPS.indexOf(op));
        for (let i = 0; i < 500; i++) {
          const q = makeQuestion(op, level, rng);
          expect(answerIsRight(q), q.text).toBe(true);
          expect(Number.isInteger(q.answer), q.text).toBe(true);
          expect(q.answer, q.text).toBeGreaterThanOrEqual(0);
          expect(Number.isInteger(q.a), q.text).toBe(true);
        }
      });
    }
  }

  it('division gives whole answers below Hard', () => {
    for (const level of LEVELS.filter((l) => !l.div.decimals)) {
      const rng = seededRng(5);
      for (let i = 0; i < 300; i++) expect(makeQuestion('div', level, rng).answer % 100).toBe(0);
    }
  });

  it('Hard division includes .25, .5 and .75 answers', () => {
    const rng = seededRng(6);
    const fracs = new Set<number>();
    for (let i = 0; i < 1000; i++) fracs.add(makeQuestion('div', LEVELS[2]!, rng).answer % 100);
    expect([...fracs].sort((x, y) => x - y)).toEqual([0, 25, 50, 75]);
  });

  it('Hard multiplication includes × 25, 99 and 101', () => {
    const rng = seededRng(7);
    const factors = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const q = makeQuestion('mul', LEVELS[2]!, rng);
      factors.add(q.a).add(q.b);
    }
    for (const f of [25, 99, 101]) expect(factors).toContain(f);
  });

  it('percentages use the level values and steps', () => {
    const level = LEVELS[1]!;
    const rng = seededRng(8);
    for (let i = 0; i < 300; i++) {
      const q = makeQuestion('pct', level, rng);
      expect(level.pct.percents).toContain(q.a);
      expect(q.b % level.pct.step).toBe(0);
      expect(q.b).toBeGreaterThanOrEqual(level.pct.of[0]);
      expect(q.b).toBeLessThanOrEqual(level.pct.of[1]);
    }
  });

  it('squares and roots both appear, written as x² and √n', () => {
    const rng = seededRng(9);
    const texts = Array.from({ length: 100 }, () => makeQuestion('sq', LEVELS[0]!, rng).text);
    expect(texts.some((t) => /^\d+²$/.test(t))).toBe(true);
    expect(texts.some((t) => /^√\d+$/.test(t))).toBe(true);
  });
});

describe('createGenerator', () => {
  it('numbers questions from 1 and only uses chosen operations', () => {
    const next = createGenerator({ ops: ['pct', 'sq'], level: 2, timeSec: 60, questions: null }, seededRng(3));
    for (let i = 1; i <= 50; i++) {
      const q = next();
      expect(q.id).toBe(i);
      expect(['pct', 'sq']).toContain(q.op);
    }
  });

  it('never repeats the previous question', () => {
    const next = createGenerator({ ops: ['add'], level: 1, timeSec: 60, questions: null }, seededRng(9));
    let prev = next();
    for (let i = 0; i < 500; i++) {
      const q = next();
      expect(q.text).not.toBe(prev.text);
      prev = q;
    }
  });

  it('rejects empty operations', () => {
    expect(() => createGenerator({ ops: [], level: 1, timeSec: 60, questions: null })).toThrow();
  });
});
