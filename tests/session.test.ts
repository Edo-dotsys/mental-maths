import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/engine/generate';
import { createSession } from '../src/engine/session';
import type { Settings } from '../src/engine/types';

const settings: Settings = { ops: ['add', 'mul'], level: 2, durationSec: 60 };

function fakeClock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe('createSession', () => {
  it('counts down from the chosen duration', () => {
    const clock = fakeClock();
    const s = createSession(settings, { now: clock.now, rng: seededRng(1) });
    expect(s.remainingMs()).toBe(60_000);
    clock.advance(15_000);
    expect(s.remainingMs()).toBe(45_000);
    expect(s.isOver()).toBe(false);
    clock.advance(50_000);
    expect(s.remainingMs()).toBe(0);
    expect(s.isOver()).toBe(true);
  });

  it('marks answers, times each one from when it appeared, and moves on', () => {
    const clock = fakeClock();
    const s = createSession(settings, { now: clock.now, rng: seededRng(2) });

    const first = s.current();
    clock.advance(1500);
    const a1 = s.submit(String(first.answer))!;
    expect(a1).toMatchObject({ correct: true, timeMs: 1500 });
    expect(s.current().id).toBe(2);

    const second = s.current();
    clock.advance(2500);
    const a2 = s.submit(String(second.answer + 1))!;
    expect(a2).toMatchObject({ correct: false, timeMs: 2500 });
    expect(s.log()).toHaveLength(2);
  });

  it('refuses answers once time is up and does not count the last question', () => {
    const clock = fakeClock();
    const s = createSession(settings, { now: clock.now, rng: seededRng(3) });
    s.submit(String(s.current().answer));
    clock.advance(61_000);
    expect(s.submit('1')).toBeNull();
    const r = s.finish();
    expect(r.total).toBe(1);
    expect(r.durationSec).toBe(60);
  });

  it('can be ended early, using the time actually played', () => {
    const clock = fakeClock();
    const s = createSession(settings, { now: clock.now, rng: seededRng(4) });
    for (let i = 0; i < 5; i++) {
      clock.advance(2000);
      s.submit(String(s.current().answer));
    }
    const r = s.finish();
    expect(r.correct).toBe(5);
    expect(r.durationSec).toBe(10);
    expect(r.perMinute).toBe(30);
    expect(s.isOver()).toBe(true);
    expect(s.remainingMs()).toBe(0);
    expect(s.submit('1')).toBeNull();
  });

  it('gives the same result when finish is called twice', () => {
    const clock = fakeClock();
    const s = createSession(settings, { now: clock.now, rng: seededRng(5) });
    clock.advance(5000);
    const r1 = s.finish();
    clock.advance(5000);
    expect(s.finish()).toEqual(r1);
  });
});
