// Creates questions. Pure: randomness comes from the injected Rng.
// All operands are whole numbers; answers are whole hundredths.
import { getLevel, OP_SYMBOL } from '../config';
import type { LevelSpec, Op, Question, Range, Rng, Settings } from './types';

/** Integer in the inclusive range [min, max]. */
export function randInt(rng: Rng, [min, max]: Range): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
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

type Parts = Pick<Question, 'a' | 'b' | 'answer' | 'text'>;

function add(level: LevelSpec, rng: Rng): Parts {
  const a = randInt(rng, level.add);
  const b = randInt(rng, level.add);
  return { a, b, answer: (a + b) * 100, text: `${a} + ${b}` };
}

function sub(level: LevelSpec, rng: Rng): Parts {
  const x = randInt(rng, level.sub);
  const y = randInt(rng, level.sub);
  const a = Math.max(x, y);
  const b = Math.min(x, y);
  return { a, b, answer: (a - b) * 100, text: `${a} ${OP_SYMBOL.sub} ${b}` };
}

function mul(level: LevelSpec, rng: Rng): Parts {
  const { a: ra, b: rb, special } = level.mul;
  const x = randInt(rng, ra);
  const y = special.length > 0 && rng() < 0.25 ? pick(rng, special) : randInt(rng, rb);
  // Either order, so both "7 × 12" and "12 × 7" come up.
  const [a, b] = rng() < 0.5 ? [x, y] : [y, x];
  return { a, b, answer: a * b * 100, text: `${a} × ${b}` };
}

function div(level: LevelSpec, rng: Rng): Parts {
  const { divisor, quotient, decimals } = level.div;
  const b = randInt(rng, divisor);
  // Only fractions that give a whole dividend: .25/.75 need b divisible by 4,
  // .5 needs b even.
  const fracs = !decimals ? [0] : b % 4 === 0 ? [0, 25, 50, 75] : b % 2 === 0 ? [0, 50] : [0];
  const answer = randInt(rng, quotient) * 100 + pick(rng, fracs);
  const a = (b * answer) / 100;
  return { a, b, answer, text: `${a} ÷ ${b}` };
}

function pct(level: LevelSpec, rng: Rng): Parts {
  const { percents, of, step } = level.pct;
  const a = pick(rng, percents);
  const b = randInt(rng, [Math.ceil(of[0] / step), Math.floor(of[1] / step)]) * step;
  // a% of b = a × b / 100, which is exactly a × b hundredths.
  return { a, b, answer: a * b, text: `${a}% of ${b}` };
}

function sq(level: LevelSpec, rng: Rng): Parts {
  const [min, max] = level.sq.base;
  const pool = [...Array.from({ length: max - min + 1 }, (_, i) => min + i), ...level.sq.extra];
  const base = pick(rng, pool);
  if (rng() < 0.5) {
    return { a: base, b: 2, answer: base * base * 100, text: `${base}²` };
  }
  const n = base * base;
  return { a: n, b: 0.5, answer: base * 100, text: `√${n}` };
}

const MAKERS: Record<Op, (level: LevelSpec, rng: Rng) => Parts> = { add, sub, mul, div, pct, sq };

/** Builds one question for an operation at a level (id is set to 0). */
export function makeQuestion(op: Op, level: LevelSpec, rng: Rng): Question {
  return { id: 0, op, ...MAKERS[op](level, rng) };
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
      q = makeQuestion(pick(rng, settings.ops), level, rng);
      tries++;
    } while (q.text === previous && tries < 20);
    previous = q.text;
    id++;
    return { ...q, id };
  };
}
