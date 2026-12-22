// Saves settings and history in localStorage under one versioned key.
// To change the stored shape: bump VERSION and add a step in migrate().
import { DEFAULT_SETTINGS, LEVELS, OPS, TIME_OPTIONS } from './config';
import type { Op, Result, Settings } from './engine/types';

const KEY = 'mental-maths';
const VERSION = 1;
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

/** The subset of the Web Storage API used here, so tests can pass a fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // e.g. storage blocked by privacy settings
  }
}

function fresh(): Stored {
  return { version: VERSION, settings: { ...DEFAULT_SETTINGS }, history: [] };
}

/** Repairs settings from storage, falling back to defaults per field. */
export function cleanSettings(raw: unknown): Settings {
  const s = (raw ?? {}) as Partial<Settings>;
  const ops = Array.isArray(s.ops)
    ? OPS.filter((op): op is Op => (s.ops as unknown[]).includes(op))
    : [];
  const level = LEVELS.some((l) => l.id === s.level) ? s.level! : DEFAULT_SETTINGS.level;
  const durationSec = TIME_OPTIONS.includes(s.durationSec as number)
    ? s.durationSec!
    : DEFAULT_SETTINGS.durationSec;
  return { ops: ops.length > 0 ? ops : [...DEFAULT_SETTINGS.ops], level, durationSec };
}

function migrate(data: unknown): Stored {
  const d = data as { version?: unknown; settings?: unknown; history?: unknown } | null;
  if (!d || d.version !== VERSION) return fresh(); // unknown or future version
  return {
    version: VERSION,
    settings: cleanSettings(d.settings),
    history: Array.isArray(d.history) ? (d.history as HistoryEntry[]).slice(-MAX_HISTORY) : [],
  };
}

export function load(store: KeyValueStore | null = defaultStore()): Stored {
  if (!store) return fresh();
  try {
    const raw = store.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : fresh();
  } catch {
    return fresh();
  }
}

function save(data: Stored, store: KeyValueStore | null): void {
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(data));
  } catch {
    // Full or blocked storage: the app still works, it just won't remember.
  }
}

export function saveSettings(settings: Settings, store: KeyValueStore | null = defaultStore()): void {
  const data = load(store);
  save({ ...data, settings }, store);
}

export function addHistory(
  settings: Settings,
  result: Result,
  store: KeyValueStore | null = defaultStore(),
): HistoryEntry {
  const entry: HistoryEntry = {
    at: new Date().toISOString(),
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
    a.durationSec === b.durationSec &&
    a.ops.length === b.ops.length &&
    a.ops.every((op) => b.ops.includes(op))
  );
}
