// Presets, levels, time and question options. Plain data, safe for the engine
// to import. See docs/DESIGN.md.
import type { LevelSpec, Op, Settings } from './engine/types';

export const OPS: readonly Op[] = ['add', 'sub', 'mul', 'div', 'pct', 'sq'];

export const OP_SYMBOL: Record<Op, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
  pct: '%',
  sq: 'x²',
};

export const OP_NAME: Record<Op, string> = {
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
  pct: 'Percentages',
  sq: 'Squares & roots',
};

export const LEVELS: readonly LevelSpec[] = [
  {
    id: 1,
    name: 'Easy',
    add: [1, 20],
    sub: [1, 20],
    mul: { a: [2, 10], b: [2, 10], special: [] },
    div: { divisor: [2, 10], quotient: [1, 10], decimals: false },
    pct: { percents: [10, 50], of: [10, 200], step: 10 },
    sq: { base: [1, 12], extra: [] },
  },
  {
    id: 2,
    name: 'Medium',
    add: [10, 99],
    sub: [10, 99],
    mul: { a: [11, 25], b: [2, 12], special: [] },
    div: { divisor: [2, 12], quotient: [2, 25], decimals: false },
    pct: { percents: [5, 10, 20, 25, 50, 75], of: [20, 200], step: 20 },
    sq: { base: [1, 20], extra: [] },
  },
  {
    id: 3,
    name: 'Hard',
    add: [100, 999],
    sub: [100, 999],
    mul: { a: [11, 99], b: [2, 12], special: [25, 99, 101] },
    div: { divisor: [2, 20], quotient: [2, 30], decimals: true },
    pct: { percents: Array.from({ length: 99 }, (_, i) => i + 1), of: [20, 500], step: 10 },
    sq: { base: [1, 30], extra: [35, 45, 55, 65, 75, 85, 95] },
  },
];

/** Seconds; null means no time limit. */
export const TIME_OPTIONS: readonly (number | null)[] = [60, 120, 300, null];

/** Number of questions; null means no question limit. */
export const QUESTION_OPTIONS: readonly (number | null)[] = [10, 20, 50, null];

export interface Preset {
  id: string;
  name: string;
  description: string;
  settings: Settings;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'warmup',
    name: 'Warm-up',
    description: '+ −, easy, 1 min',
    settings: { ops: ['add', 'sub'], level: 1, timeSec: 60, questions: null },
  },
  {
    id: 'tables',
    name: 'Times tables',
    description: '× ÷, easy, 20 questions',
    settings: { ops: ['mul', 'div'], level: 1, timeSec: null, questions: 20 },
  },
  {
    id: 'daily',
    name: 'Daily mix',
    description: 'All six, medium, 2 min',
    settings: { ops: [...OPS], level: 2, timeSec: 120, questions: null },
  },
  {
    id: 'exam',
    name: 'Exam drill',
    description: 'All six, hard, 50 questions or 5 min',
    settings: { ops: [...OPS], level: 3, timeSec: 300, questions: 50 },
  },
];

export const DEFAULT_SETTINGS: Settings = PRESETS[2]!.settings;

/** The level spec for an id, clamped to the available levels. */
export function getLevel(id: number): LevelSpec {
  const index = Math.min(Math.max(Math.round(id), 1), LEVELS.length) - 1;
  return LEVELS[index]!;
}
