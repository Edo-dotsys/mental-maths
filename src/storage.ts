// Settings and history in localStorage, under one versioned key.
// To change the stored shape: bump VERSION and add a step to migrate().
// Empty, blocked or damaged storage never throws: the app falls back to defaults.
import { DEFAULT_SETTINGS, LEVELS, OPS, QUESTION_OPTIONS, TIME_OPTIONS } from './config';
import type { Op, Result, Settings } from './engine/types';

const KEY = 'mental-maths';
export const VERSION = 2;
const MAX_HISTORY = 100;

export interface HistoryEntry {
  /** ISO timestamp. */
  at: string;
  settings: Settings;
  correct: number;
  total: number;
  accuracy: number;
  perMinute: number;
}

export interface Stored {
  version: typeof VERSION;
  settings: Settings;
  history: HistoryEntry[];
}

/** The part of the Web Storage API used here, so tests can pass a fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // e.g. blocked by privacy settings
  }
}

function fresh(): Stored {
  return { version: VERSION, settings: { ...DEFAULT_SETTINGS, ops: [...DEFAULT_SETTINGS.ops] }, history: [] };
}

type Loose = Record<string, unknown>;
const isObject = (x: unknown): x is Loose => typeof x === 'object' && x !== null;

/** Repairs settings, falling back to defaults field by field. */
export function cleanSettings(raw: unknown): Settings {
  const s = isObject(raw) ? raw : {};
  const ops = Array.isArray(s.ops) ? OPS.filter((op): op is Op => (s.ops as unknown[]).includes(op)) : [];
  const level = LEVELS.some((l) => l.id === s.level) ? (s.level as number) : DEFAULT_SETTINGS.level;
  const timeSec = TIME_OPTIONS.includes(s.timeSec as number | null)
    ? (s.timeSec as number | null)
    : DEFAULT_SETTINGS.timeSec;
  const questions = QUESTION_OPTIONS.includes(s.questions as number | null)
    ? (s.questions as number | null)
    : DEFAULT_SETTINGS.questions;
  const noLimit = timeSec === null && questions === null;
  return {
    ops: ops.length > 0 ? ops : [...DEFAULT_SETTINGS.ops],
    level,
    timeSec: noLimit ? DEFAULT_SETTINGS.timeSec : timeSec,
    questions,
  };
}

function cleanHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (h): h is Loose =>
        isObject(h) && typeof h.at === 'string' && typeof h.correct === 'number' && typeof h.total === 'number',
    )
    .map((h) => ({
      at: h.at as string,
      settings: cleanSettings(h.settings),
      correct: h.correct as number,
      total: h.total as number,
      accuracy: typeof h.accuracy === 'number' ? h.accuracy : 0,
      perMinute: typeof h.perMinute === 'number' ? h.perMinute : 0,
    }))
    .slice(-MAX_HISTORY);
}

/** Version 1 (first release): 5 levels, durationSec, no question limit. */
function settingsFromV1(raw: unknown): Loose {
  const s = isObject(raw) ? raw : {};
  const levelMap: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 3 };
  const duration = s.durationSec === 30 ? 60 : s.durationSec;
  return { ops: s.ops, level: levelMap[s.level as number], timeSec: duration, questions: null };
}

/** Brings any stored version up to the current one, or null if unknown. */
export function migrate(data: unknown): Stored | null {
  if (!isObject(data)) return null;
  let d = data;
  if (d.version === 1) {
    d = {
      version: 2,
      settings: settingsFromV1(d.settings),
      history: Array.isArray(d.history)
        ? d.history.map((h: unknown) => (isObject(h) ? { ...h, settings: settingsFromV1(h.settings) } : h))
        : [],
    };
  }
  if (d.version !== VERSION) return null; // future or unknown version
  return { version: VERSION, settings: cleanSettings(d.settings), history: cleanHistory(d.history) };
}

export function load(store: KeyValueStore | null = defaultStore()): Stored {
  if (!store) return fresh();
  try {
    const raw = store.getItem(KEY);
    return (raw && migrate(JSON.parse(raw))) || fresh();
  } catch {
    return fresh();
  }
}

function save(data: Stored, store: KeyValueStore | null): void {
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(data));
  } catch {
    // Full or blocked: the app still works, it just won't remember.
  }
}

export function saveSettings(settings: Settings, store: KeyValueStore | null = defaultStore()): void {
  save({ ...load(store), settings }, store);
}

export function addHistory(
  settings: Settings,
  result: Result,
  store: KeyValueStore | null = defaultStore(),
  at: Date = new Date(),
): HistoryEntry {
  const entry: HistoryEntry = {
    at: at.toISOString(),
    settings,
    correct: result.correct,
    total: result.total,
    accuracy: result.accuracy,
    perMinute: result.perMinute,
  };
  const data = load(store);
  save({ ...data, history: [...data.history, entry].slice(-MAX_HISTORY) }, store);
  return entry;
}

export function sameSettings(a: Settings, b: Settings): boolean {
  return (
    a.level === b.level &&
    a.timeSec === b.timeSec &&
    a.questions === b.questions &&
    a.ops.length === b.ops.length &&
    a.ops.every((op) => b.ops.includes(op))
  );
}

/** Highest correct count in history for the same settings, or null. */
export function bestFor(settings: Settings, history: readonly HistoryEntry[]): number | null {
  const same = history.filter((h) => sameSettings(h.settings, settings));
  return same.length ? Math.max(...same.map((h) => h.correct)) : null;
}
