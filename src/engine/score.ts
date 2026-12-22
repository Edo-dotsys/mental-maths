// Marks answers and calculates results. Pure.
import type { Answer, Op, OpStats, Question, Result } from './types';

/**
 * Reads what the user typed. Accepts whole numbers with optional sign,
 * spaces or thousands commas. Returns null for blank or unreadable input.
 */
export function parseAnswer(input: string): number | null {
  const cleaned = input.trim().replace(/[−–]/g, '-').replace(/[\s,]/g, '');
  if (!/^-?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function mark(question: Question, input: string, timeMs: number): Answer {
  const given = parseAnswer(input);
  return {
    question,
    given,
    correct: given === question.answer,
    timeMs: Math.max(0, timeMs),
  };
}

function emptyByOp(): Record<Op, OpStats> {
  return {
    add: { total: 0, correct: 0 },
    sub: { total: 0, correct: 0 },
    mul: { total: 0, correct: 0 },
    div: { total: 0, correct: 0 },
  };
}

export function summarise(answers: readonly Answer[], durationSec: number): Result {
  const byOp = emptyByOp();
  let correct = 0;
  let totalMs = 0;

  for (const a of answers) {
    const stats = byOp[a.question.op];
    stats.total++;
    totalMs += a.timeMs;
    if (a.correct) {
      stats.correct++;
      correct++;
    }
  }

  const total = answers.length;
  const minutes = durationSec / 60;

  return {
    total,
    correct,
    wrong: total - correct,
    accuracy: total === 0 ? 0 : correct / total,
    durationSec,
    perMinute: minutes > 0 ? correct / minutes : 0,
    avgMs: total === 0 ? 0 : totalMs / total,
    byOp,
    misses: answers.filter((a) => !a.correct),
  };
}
