// Reads and marks answers, calculates results. Pure.
//
// Numbers are never compared as floating point. Answers are stored as whole
// hundredths (2.5 → 250) and typed input is turned into canonical decimal
// text ("02,50" → "2.5"), so marking is an exact string comparison.
import type { Answer, Op, OpStats, Question, Result } from './types';

/** Formats whole hundredths as decimal text: 250 → "2.5", 1205 → "12.05". */
export function formatNumber(hundredths: number): string {
  const sign = hundredths < 0 ? '-' : '';
  const abs = Math.abs(hundredths);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  if (frac === 0) return `${sign}${whole}`;
  const digits = String(frac).padStart(2, '0').replace(/0$/, '');
  return `${sign}${whole}.${digits}`;
}

/**
 * Reads what the user typed into canonical decimal text, or null when it is
 * blank. Accepts "2.5", "2,5", " 2.50 ", "−3", ".5". Unreadable input is
 * returned as typed (trimmed), so it is shown to the user and marked wrong.
 */
export function parseAnswer(input: string): string | null {
  const raw = input.trim();
  if (raw === '') return null;

  const cleaned = raw.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(cleaned);
  if (!match || (match[2] === '' && !match[3])) return raw;

  const sign = match[1]!;
  const whole = match[2]!.replace(/^0+(?=\d)/, '') || '0';
  const frac = (match[3] ?? '').replace(/0+$/, '');
  const text = frac ? `${whole}.${frac}` : whole;
  return text === '0' ? '0' : sign + text;
}

export function mark(question: Question, input: string, timeMs: number): Answer {
  const given = parseAnswer(input);
  return {
    question,
    given,
    correct: given === formatNumber(question.answer),
    timeMs: Math.max(0, timeMs),
  };
}

function emptyByOp(): Record<Op, OpStats> {
  return {
    add: { total: 0, correct: 0 },
    sub: { total: 0, correct: 0 },
    mul: { total: 0, correct: 0 },
    div: { total: 0, correct: 0 },
    pct: { total: 0, correct: 0 },
    sq: { total: 0, correct: 0 },
  };
}

export function summarise(answers: readonly Answer[], durationSec: number): Result {
  const byOp = emptyByOp();
  let correct = 0;
  let skipped = 0;
  let totalMs = 0;

  for (const a of answers) {
    const stats = byOp[a.question.op];
    stats.total++;
    totalMs += a.timeMs;
    if (a.correct) {
      stats.correct++;
      correct++;
    } else if (a.given === null) {
      skipped++;
    }
  }

  const total = answers.length;
  const minutes = durationSec / 60;

  return {
    total,
    correct,
    wrong: total - correct - skipped,
    skipped,
    accuracy: total === 0 ? 0 : correct / total,
    durationSec,
    perMinute: minutes > 0 ? correct / minutes : 0,
    avgMs: total === 0 ? 0 : totalMs / total,
    byOp,
    misses: answers.filter((a) => !a.correct),
  };
}
