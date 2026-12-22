// Shared data shapes. Types only: no runtime code, no DOM.

export type Op = 'add' | 'sub' | 'mul' | 'div';

/** Inclusive integer range [min, max]. */
export type Range = readonly [number, number];

/** A source of random numbers in [0, 1). Injected so tests are deterministic. */
export type Rng = () => number;

/** A clock returning milliseconds. Injected so tests can control time. */
export type Now = () => number;

export interface LevelSpec {
  id: number;
  name: string;
  add: Range;
  sub: Range;
  /** Ranges for the two factors. */
  mul: readonly [Range, Range];
  div: { divisor: Range; quotient: Range };
}

export interface Question {
  id: number;
  op: Op;
  a: number;
  b: number;
  answer: number;
  /** Display form, e.g. "7 × 8". */
  text: string;
}

export interface Answer {
  question: Question;
  /** Parsed number the user typed; null when blank or unreadable (a skip). */
  given: number | null;
  correct: boolean;
  /** Time from the question appearing to the answer being submitted. */
  timeMs: number;
}

export interface Settings {
  ops: Op[];
  level: number;
  durationSec: number;
}

export interface OpStats {
  total: number;
  correct: number;
}

export interface Result {
  total: number;
  correct: number;
  wrong: number;
  /** 0..1; 0 when nothing was answered. */
  accuracy: number;
  /** Seconds actually played (shorter than the setting if ended early). */
  durationSec: number;
  /** Correct answers per minute. */
  perMinute: number;
  /** Mean time per answered question, in ms; 0 when nothing was answered. */
  avgMs: number;
  byOp: Record<Op, OpStats>;
  misses: Answer[];
}
