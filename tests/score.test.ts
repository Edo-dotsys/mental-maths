import { describe, expect, it } from 'vitest';
import { formatNumber, mark, parseAnswer, summarise } from '../src/engine/score';
import type { Answer, Op, Question } from '../src/engine/types';

const q = (op: Op, answer: number): Question => ({ id: 1, op, a: 0, b: 0, answer, text: '?' });

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [700, '7'],
    [250, '2.5'],
    [1205, '12.05'],
    [5, '0.05'],
    [326700, '3267'],
    [-150, '-1.5'],
  ])('%d hundredths → %s', (h, text) => {
    expect(formatNumber(h)).toBe(text);
  });
});

describe('parseAnswer', () => {
  it.each([
    ['2.5', '2.5'],
    ['2,5', '2.5'],
    [' 2.50 ', '2.5'],
    ['02,50', '2.5'],
    ['.5', '0.5'],
    ['5.', '5'],
    ['1 000', '1000'],
    ['-3', '-3'],
    ['−3', '-3'],
    ['-0', '0'],
    ['0.0', '0'],
    ['3267', '3267'],
  ])('reads %j as %j', (input, expected) => {
    expect(parseAnswer(input)).toBe(expected);
  });

  it.each(['', '   '])('treats %j as a skip', (input) => {
    expect(parseAnswer(input)).toBeNull();
  });

  it.each(['abc', '2.5.1', '1,000.5', '.', '-', '5a'])('keeps unreadable %j as typed', (input) => {
    expect(parseAnswer(input)).toBe(input);
  });
});

describe('mark', () => {
  it('accepts both decimal separators', () => {
    expect(mark(q('div', 350), '3.5', 100).correct).toBe(true);
    expect(mark(q('div', 350), '3,5', 100).correct).toBe(true);
    expect(mark(q('div', 350), '3.50', 100).correct).toBe(true);
  });

  it('compares exactly, with no floating-point error', () => {
    // 0.1 + 0.2 !== 0.3 in floating point; here 0.3 is 30 hundredths.
    expect(mark(q('pct', 30), '0.3', 100).correct).toBe(true);
    expect(mark(q('pct', 30), String(0.1 + 0.2), 100).correct).toBe(false);
  });

  it('marks wrong, skipped and unreadable answers', () => {
    expect(mark(q('mul', 5600), '54', 900)).toMatchObject({ given: '54', correct: false });
    expect(mark(q('mul', 5600), '', 500)).toMatchObject({ given: null, correct: false });
    expect(mark(q('mul', 5600), 'abc', 500)).toMatchObject({ given: 'abc', correct: false });
  });

  it('never records negative time', () => {
    expect(mark(q('add', 400), '4', -10).timeMs).toBe(0);
  });
});

describe('summarise', () => {
  const answers: Answer[] = [
    mark(q('add', 500), '5', 1000),
    mark(q('add', 800), '9', 2000),
    mark(q('mul', 900), '9', 3000),
    mark(q('div', 400), '', 2000),
    mark(q('pct', 1250), '12,5', 2000),
  ];

  it('counts, rates and breaks down by operation', () => {
    const r = summarise(answers, 60);
    expect(r).toMatchObject({ total: 5, correct: 3, wrong: 1, skipped: 1 });
    expect(r.accuracy).toBe(0.6);
    expect(r.perMinute).toBe(3);
    expect(r.avgMs).toBe(2000);
    expect(r.byOp.add).toEqual({ total: 2, correct: 1 });
    expect(r.byOp.pct).toEqual({ total: 1, correct: 1 });
    expect(r.byOp.sq).toEqual({ total: 0, correct: 0 });
    expect(r.misses.map((m) => m.question.answer)).toEqual([800, 400]);
  });

  it('scales per-minute by duration', () => {
    expect(summarise(answers, 30).perMinute).toBe(6);
  });

  it('handles no answers without dividing by zero', () => {
    expect(summarise([], 0)).toMatchObject({ total: 0, accuracy: 0, perMinute: 0, avgMs: 0 });
  });
});
