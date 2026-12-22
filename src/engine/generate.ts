// Creates questions. Pure: randomness comes from the injected Rng.
import { getLevel, OP_SYMBOL } from '../config';
import type { LevelSpec, Op, Question, Range, Rng, Settings } from './types';

/** Integer in the inclusive range [min, max]. */
export function randInt(rng: Rng, [min, max]: Range): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Small seeded PRNG (mulberry32) for reproducible sequences in tests. */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds one question for an operation at a level (id is set to 0). */
export function makeQuestion(op: Op, level: LevelSpec, rng: Rng): Question {
  let a: number;
  let b: number;
  let answer: number;

  switch (op) {
    case 'add':
      a = randInt(rng, level.add);
      b = randInt(rng, level.add);
      answer = a + b;
      break;
    case 'sub': {
      // Never negative: the larger number goes first.
      const x = randInt(rng, level.sub);
      const y = randInt(rng, level.sub);
      a = Math.max(x, y);
      b = Math.min(x, y);
      answer = a - b;
      break;
    }
    case 'mul': {
      const x = randInt(rng, level.mul[0]);
      const y = randInt(rng, level.mul[1]);
      // Show either order, so both "7 × 12" and "12 × 7" come up.
      [a, b] = rng() < 0.5 ? [x, y] : [y, x];
      answer = a * b;
      break;
    }
    case 'div': {
      // Always exact: pick divisor and quotient, then multiply.
      b = randInt(rng, level.div.divisor);
      answer = randInt(rng, level.div.quotient);
      a = b * answer;
      break;
    }
  }

  return { id: 0, op, a, b, answer, text: `${a} ${OP_SYMBOL[op]} ${b}` };
}

/**
 * Returns a function producing an endless stream of questions for the
 * settings, numbered from 1, never repeating the previous question.
 */
export function createGenerator(settings: Settings, rng: Rng = Math.random): () => Question {
  if (settings.ops.length === 0) throw new Error('At least one operation is required');
  const level = getLevel(settings.level);
  let id = 0;
  let previous = '';

  return () => {
    let q: Question;
    let tries = 0;
    do {
      const op = settings.ops[Math.floor(rng() * settings.ops.length)]!;
      q = makeQuestion(op, level, rng);
      tries++;
    } while (q.text === previous && tries < 20);
    previous = q.text;
    id++;
    return { ...q, id };
  };
}
