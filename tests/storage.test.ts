import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/config';
import { summarise } from '../src/engine/score';
import type { Settings } from '../src/engine/types';
import { addHistory, bestFor, load, saveSettings, VERSION, type KeyValueStore } from '../src/storage';

function memoryStore(initial?: string): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set('mental-maths', initial);
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const blockedStore: KeyValueStore = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('SecurityError');
  },
};

const custom: Settings = { ops: ['pct', 'sq'], level: 3, timeSec: null, questions: 20 };

describe('storage', () => {
  it('uses defaults when storage is empty', () => {
    expect(load(memoryStore())).toEqual({ version: VERSION, settings: DEFAULT_SETTINGS, history: [] });
  });

  it('uses defaults when storage is missing or blocked, and saving does not throw', () => {
    expect(load(null).settings).toEqual(DEFAULT_SETTINGS);
    expect(load(blockedStore).settings).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(custom, blockedStore)).not.toThrow();
    expect(() => addHistory(custom, summarise([], 10), blockedStore)).not.toThrow();
  });

  it.each(['not json', '"a string"', 'null', '{"version":99,"settings":{}}', '[]'])(
    'uses defaults for damaged or unknown data %j',
    (raw) => {
      expect(load(memoryStore(raw)).settings).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('saves with a version number and reads settings back', () => {
    const store = memoryStore();
    saveSettings(custom, store);
    expect(JSON.parse(store.data.get('mental-maths')!).version).toBe(VERSION);
    expect(load(store).settings).toEqual(custom);
  });

  it('repairs bad fields one by one', () => {
    const raw = JSON.stringify({
      version: VERSION,
      settings: { ops: ['pct', 'nope'], level: 9, timeSec: 7, questions: 20 },
      history: [{ at: 'x', correct: 3, total: 4 }, 'junk', { correct: 'no' }],
    });
    const data = load(memoryStore(raw));
    expect(data.settings).toEqual({ ops: ['pct'], level: DEFAULT_SETTINGS.level, timeSec: DEFAULT_SETTINGS.timeSec, questions: 20 });
    expect(data.history).toHaveLength(1);
  });

  it('migrates version 1 data instead of discarding it', () => {
    const v1 = JSON.stringify({
      version: 1,
      settings: { ops: ['add', 'mul'], level: 5, durationSec: 30 },
      history: [
        { at: '2026-12-22T10:00:00Z', settings: { ops: ['div'], level: 2, durationSec: 120 }, correct: 12, total: 14, accuracy: 0.86, perMinute: 6 },
      ],
    });
    const data = load(memoryStore(v1));
    expect(data.version).toBe(VERSION);
    expect(data.settings).toEqual({ ops: ['add', 'mul'], level: 3, timeSec: 60, questions: null });
    expect(data.history[0]!.settings).toEqual({ ops: ['div'], level: 1, timeSec: 120, questions: null });
    expect(data.history[0]!.correct).toBe(12);
  });

  it('adds history, keeps the last 100, and finds the best for the same settings', () => {
    const store = memoryStore();
    const result = (correct: number) => ({ ...summarise([], 60), correct });
    for (let i = 0; i < 105; i++) addHistory(custom, result(i % 10), store);
    addHistory(DEFAULT_SETTINGS, result(50), store);
    const { history } = load(store);
    expect(history).toHaveLength(100);
    expect(bestFor(custom, history)).toBe(9);
    expect(bestFor({ ...custom, ops: ['sq', 'pct'] }, history)).toBe(9); // order doesn't matter
    expect(bestFor({ ...custom, level: 1 }, history)).toBeNull();
  });
});
