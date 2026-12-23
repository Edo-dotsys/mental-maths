// Runs one test: limits, current question, answer log. Pure: the clock and
// randomness are injected, and the UI drives it (no timers in here).
import { createGenerator } from './generate';
import { mark, summarise } from './score';
import type { Answer, Now, Question, Result, Rng, Settings } from './types';

export interface SessionOptions {
  rng?: Rng;
  now?: Now;
}

export interface Session {
  readonly settings: Settings;
  /** The question currently on screen. */
  current(): Question;
  /** Milliseconds left, never below 0; null when there is no time limit. */
  remainingMs(): number | null;
  /** Milliseconds since the start (stops when the test ends). */
  elapsedMs(): number;
  /** Questions answered or skipped so far. */
  answered(): number;
  /** True once a limit is reached or finish() has been called. */
  isOver(): boolean;
  /** Marks the input against the current question and moves on. Null if over. */
  submit(input: string): Answer | null;
  /** Answers so far, oldest first. */
  log(): readonly Answer[];
  /** Ends the test (if still running) and returns the result. */
  finish(): Result;
}

export function createSession(settings: Settings, options: SessionOptions = {}): Session {
  if (settings.timeSec === null && settings.questions === null) {
    throw new Error('Set a time limit, a question limit, or both');
  }
  const now = options.now ?? (() => Date.now());
  const next = createGenerator(settings, options.rng);
  const startedAt = now();
  const endsAt = settings.timeSec === null ? Infinity : startedAt + settings.timeSec * 1000;
  const answers: Answer[] = [];

  let question = next();
  let shownAt = startedAt;
  let endedAt: number | null = null;

  const timeUp = () => now() >= endsAt;
  const allAnswered = () => settings.questions !== null && answers.length >= settings.questions;
  const isOver = () => endedAt !== null || timeUp() || allAnswered();
  /** When the test stopped: on finish(), at the time limit, or at the last answer. */
  const stopTime = () => endedAt ?? Math.min(now(), endsAt);

  return {
    settings,
    current: () => question,
    remainingMs: () =>
      settings.timeSec === null ? null : endedAt !== null ? 0 : Math.max(0, endsAt - now()),
    elapsedMs: () => stopTime() - startedAt,
    answered: () => answers.length,
    isOver,
    submit(input) {
      if (isOver()) return null;
      const t = now();
      const answer = mark(question, input, t - shownAt);
      answers.push(answer);
      if (allAnswered()) {
        endedAt = t;
      } else {
        question = next();
        shownAt = t;
      }
      return answer;
    },
    log: () => answers,
    finish() {
      if (endedAt === null) endedAt = stopTime();
      // The question on screen when time ran out is not counted.
      return summarise(answers, (endedAt - startedAt) / 1000);
    },
  };
}
