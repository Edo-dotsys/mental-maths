// Shared data shapes. Types only: no runtime code, no DOM.

export type Op = 'add' | 'sub' | 'mul' | 'div' | 'pct' | 'sq';

/** Inclusive integer range [min, max]. */
export type Range = readonly [number, number];

/** A source of random numbers in [0, 1). Injected so tests are repeatable. */
export type Rng = () => number;

/** A clock returning milliseconds. Injected so tests can control time. */
export type Now = () => number;

export interface LevelSpec {
  id: number;
  name: string;
  add: Range;
  sub: Range;
  mul: {
    a: Range;
    b: Range;
    /** Special second factors, used for one question in four when present. */
    special: readonly number[];
  };
  div: {
    divisor: Range;
    quotient: Range;
    /** Allow answers ending .25, .5 or .75. */
    decimals: boolean;
  };
  pct: {
    percents: readonly number[];
    of: Range;
    /** "of" values are multiples of this step. */
    step: number;
  };
  sq: {
    base: Range;
    extra: readonly number[];
  };
}

export interface Question {
  id: number;
  op: Op;
  /**
   * The numbers in the question, always whole:
   * add/sub/mul/div: a ○ b · pct: a% of b · sq: a² when b = 2, √a when b = 0.5.
   */
  a: number;
  b: number;
  /** The answer in hundredths, so 2.5 is 250. Exact: no floating point. */
  answer: number;
  /** Display form, e.g. "7 × 8", "15% of 80", "√169". */
  text: string;
}

export interface Answer {
  question: Question;
  /** What the user typed, in canonical form ("2,50" → "2.5"); null when blank (a skip). */
  given: string | null;
  correct: boolean;
  /** Time from the question appearing to the answer being submitted. */
  timeMs: number;
}

export interface Settings {
  ops: Op[];
  level: number;
  /** Time limit in seconds, or null for none. */
  timeSec: number | null;
  /** Question limit, or null for none. At least one limit is set. */
  questions: number | null;
}

export interface OpStats {
  total: number;
  correct: number;
}

export interface Result {
  /** Questions answered or skipped. */
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** 0..1; 0 when nothing was answered. */
  accuracy: number;
  /** Seconds actually played. */
  durationSec: number;
  /** Correct answers per minute. */
  perMinute: number;
  /** Mean time per answer in ms; 0 when nothing was answered. */
  avgMs: number;
  byOp: Record<Op, OpStats>;
  misses: Answer[];
}
