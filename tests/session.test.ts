import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/engine/generate';
import { formatNumber } from '../src/engine/score';
import { createSession } from '../src/engine/session';
import type { Settings } from '../src/engine/types';

const timed: Settings = { ops: ['add', 'div'], level: 3, timeSec: 60, questions: null };
const counted: Settings = { ops: ['mul', 'pct'], level: 2, timeSec: null, questions: 3 };
const both: Settings = { ops: ['sq'], level: 1, timeSec: 60, questions: 5 };

function fakeClock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

const right = (s: ReturnType<typeof createSession>) => formatNumber(s.current().answer);

describe('createSession', () => {
  it('refuses settings with no limit', () => {
    expect(() => createSession({ ...timed, timeSec: null })).toThrow();
  });

  describe('with a time limit', () => {
    it('counts down and ends at zero', () => {
      const clock = fakeClock();
      const s = createSession(timed, { now: clock.now, rng: seededRng(1) });
      expect(s.remainingMs()).toBe(60_000);
      clock.advance(15_000);
      expect(s.remainingMs()).toBe(45_000);
      expect(s.isOver()).toBe(false);
      clock.advance(50_000);
      expect(s.remainingMs()).toBe(0);
      expect(s.isOver()).toBe(true);
      expect(s.elapsedMs()).toBe(60_000);
    });

    it('refuses answers once time is up and does not count the last question', () => {
      const clock = fakeClock();
      const s = createSession(timed, { now: clock.now, rng: seededRng(3) });
      s.submit(right(s));
      clock.advance(61_000);
      expect(s.submit('1')).toBeNull();
      const r = s.finish();
      expect(r.total).toBe(1);
      expect(r.durationSec).toBe(60);
    });
  });

  describe('with a question limit', () => {
    it('has no countdown and ends after the last question', () => {
      const clock = fakeClock();
      const s = createSession(counted, { now: clock.now, rng: seededRng(2) });
      expect(s.remainingMs()).toBeNull();
      for (let i = 0; i < 3; i++) {
        expect(s.isOver()).toBe(false);
        clock.advance(4000);
        s.submit(right(s));
      }
      expect(s.isOver()).toBe(true);
      expect(s.submit('1')).toBeNull();
      clock.advance(10_000); // idle time on the results screen is not counted
      const r = s.finish();
      expect(r).toMatchObject({ total: 3, correct: 3, durationSec: 12 });
      expect(r.perMinute).toBe(15);
    });
  });

  it('with both limits, ends at whichever comes first', () => {
    const clock = fakeClock();
    const s = createSession(both, { now: clock.now, rng: seededRng(4) });
    for (let i = 0; i < 5; i++) {
      clock.advance(1000);
      s.submit(right(s));
    }
    expect(s.isOver()).toBe(true);
    expect(s.finish().durationSec).toBe(5);

    const slow = createSession(both, { now: clock.now, rng: seededRng(4) });
    clock.advance(70_000);
    expect(slow.isOver()).toBe(true);
    expect(slow.finish().durationSec).toBe(60);
  });

  it('marks answers and times each one from when it appeared', () => {
    const clock = fakeClock();
    const s = createSession(timed, { now: clock.now, rng: seededRng(5) });
    clock.advance(1500);
    expect(s.submit(right(s))).toMatchObject({ correct: true, timeMs: 1500 });
    expect(s.current().id).toBe(2);
    clock.advance(2500);
    expect(s.submit('')).toMatchObject({ correct: false, given: null, timeMs: 2500 });
    expect(s.answered()).toBe(2);
    expect(s.log()).toHaveLength(2);
  });

  it('can be ended early, using the time actually played', () => {
    const clock = fakeClock();
    const s = createSession(timed, { now: clock.now, rng: seededRng(6) });
    clock.advance(10_000);
    const r = s.finish();
    expect(r.durationSec).toBe(10);
    expect(s.isOver()).toBe(true);
    expect(s.remainingMs()).toBe(0);
    expect(s.submit('1')).toBeNull();
    clock.advance(5000);
    expect(s.finish()).toEqual(r);
  });
});
