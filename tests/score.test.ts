import { describe, expect, it } from 'vitest';
import { mark, parseAnswer, summarise } from '../src/engine/score';
import type { Answer, Op, Question } from '../src/engine/types';

const q = (op: Op, a: number, b: number, answer: number): Question => ({
  id: 1,
  op,
  a,
  b,
  answer,
  text: `${a} ? ${b}`,
});

describe('parseAnswer', () => {
  it.each([
    ['56', 56],
    ['  56 ', 56],
    ['-4', -4],
    ['−4', -4],
    ['1,000', 1000],
    ['1 000', 1000],
    ['007', 7],
  ])('reads %j as %d', (input, expected) => {
    expect(parseAnswer(input)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '5.5', '5a', '--3'])('rejects %j', (input) => {
    expect(parseAnswer(input)).toBeNull();
  });
});

describe('mark', () => {
  it('marks right and wrong answers', () => {
    expect(mark(q('mul', 7, 8, 56), '56', 1200)).toMatchObject({ given: 56, correct: true, timeMs: 1200 });
    expect(mark(q('mul', 7, 8, 56), '54', 900)).toMatchObject({ given: 54, correct: false });
  });

  it('treats blank input as a skipped miss', () => {
    expect(mark(q('add', 2, 2, 4), '', 500)).toMatchObject({ given: null, correct: false });
  });

  it('never records negative time', () => {
    expect(mark(q('add', 2, 2, 4), '4', -10).timeMs).toBe(0);
  });
});

describe('summarise', () => {
  const answers: Answer[] = [
    mark(q('add', 2, 3, 5), '5', 1000),
    mark(q('add', 4, 4, 8), '9', 2000),
    mark(q('mul', 3, 3, 9), '9', 3000),
    mark(q('div', 8, 2, 4), '', 2000),
  ];

  it('counts, rates and breaks down by operation', () => {
    const r = summarise(answers, 60);
    expect(r.total).toBe(4);
    expect(r.correct).toBe(2);
    expect(r.wrong).toBe(2);
    expect(r.accuracy).toBe(0.5);
    expect(r.perMinute).toBe(2);
    expect(r.avgMs).toBe(2000);
    expect(r.byOp).toEqual({
      add: { total: 2, correct: 1 },
      sub: { total: 0, correct: 0 },
      mul: { total: 1, correct: 1 },
      div: { total: 1, correct: 0 },
    });
    expect(r.misses.map((m) => m.question.answer)).toEqual([8, 4]);
  });

  it('scales per-minute by duration', () => {
    expect(summarise(answers, 30).perMinute).toBe(4);
  });

  it('handles no answers without dividing by zero', () => {
    const r = summarise([], 0);
    expect(r).toMatchObject({ total: 0, accuracy: 0, perMinute: 0, avgMs: 0, misses: [] });
  });
});
