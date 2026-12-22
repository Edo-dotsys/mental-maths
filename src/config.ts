// Presets, levels and time options. Pure data, safe to import from the engine.
import type { LevelSpec, Op, Settings } from './engine/types';

export const OPS: readonly Op[] = ['add', 'sub', 'mul', 'div'];

export const OP_SYMBOL: Record<Op, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
};

export const OP_NAME: Record<Op, string> = {
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
};

export const LEVELS: readonly LevelSpec[] = [
  {
    id: 1,
    name: 'Starter',
    add: [1, 10],
    sub: [1, 20],
    mul: [[2, 5], [1, 10]],
    div: { divisor: [2, 5], quotient: [1, 10] },
  },
  {
    id: 2,
    name: 'Times tables',
    add: [2, 30],
    sub: [2, 30],
    mul: [[2, 10], [2, 10]],
    div: { divisor: [2, 10], quotient: [2, 10] },
  },
  {
    id: 3,
    name: 'Two-digit',
    add: [10, 99],
    sub: [10, 99],
    mul: [[2, 12], [2, 12]],
    div: { divisor: [2, 12], quotient: [2, 12] },
  },
  {
    id: 4,
    name: 'Stretch',
    add: [25, 250],
    sub: [25, 250],
    mul: [[11, 25], [2, 12]],
    div: { divisor: [3, 12], quotient: [11, 25] },
  },
  {
    id: 5,
    name: 'Expert',
    add: [100, 999],
    sub: [100, 999],
    mul: [[11, 99], [3, 12]],
    div: { divisor: [6, 15], quotient: [12, 50] },
  },
];

export const TIME_OPTIONS: readonly number[] = [30, 60, 120, 300];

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
    description: 'Easy + and −, 1 minute',
    settings: { ops: ['add', 'sub'], level: 1, durationSec: 60 },
  },
  {
    id: 'tables',
    name: 'Times tables',
    description: '× and ÷ up to 10, 2 minutes',
    settings: { ops: ['mul', 'div'], level: 2, durationSec: 120 },
  },
  {
    id: 'mixed',
    name: 'Mixed',
    description: 'All four, two-digit, 2 minutes',
    settings: { ops: ['add', 'sub', 'mul', 'div'], level: 3, durationSec: 120 },
  },
  {
    id: 'challenge',
    name: 'Challenge',
    description: 'All four, expert, 5 minutes',
    settings: { ops: ['add', 'sub', 'mul', 'div'], level: 5, durationSec: 300 },
  },
];

export const DEFAULT_SETTINGS: Settings = PRESETS[2]!.settings;

/** Returns the level spec for an id, clamped to the available levels. */
export function getLevel(id: number): LevelSpec {
  const index = Math.min(Math.max(Math.round(id), 1), LEVELS.length) - 1;
  return LEVELS[index]!;
}
