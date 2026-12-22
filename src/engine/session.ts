// Runs one test: timer, current question, answer log. Pure: the clock and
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
  /** Milliseconds left, never below 0. */
  remainingMs(): number;
  /** True once time is up or finish() has been called. */
  isOver(): boolean;
  /** Marks the input against the current question and moves on. Null if over. */
  submit(input: string): Answer | null;
  /** Answers so far, oldest first. */
  log(): readonly Answer[];
  /** Ends the test (if still running) and returns the result. */
  finish(): Result;
}

export function createSession(settings: Settings, options: SessionOptions = {}): Session {
  const now = options.now ?? (() => Date.now());
  const next = createGenerator(settings, options.rng);
  const startedAt = now();
  const endsAt = startedAt + settings.durationSec * 1000;
  const answers: Answer[] = [];

  let question = next();
  let shownAt = startedAt;
  let endedAt: number | null = null;

  const isOver = () => endedAt !== null || now() >= endsAt;

  return {
    settings,
    current: () => question,
    remainingMs: () => (endedAt !== null ? 0 : Math.max(0, endsAt - now())),
    isOver,
    submit(input) {
      if (isOver()) return null;
      const t = now();
      const answer = mark(question, input, t - shownAt);
      answers.push(answer);
      question = next();
      shownAt = t;
      return answer;
    },
    log: () => answers,
    finish() {
      if (endedAt === null) endedAt = Math.min(now(), endsAt);
      // The question on screen when time ran out is not counted.
      return summarise(answers, (endedAt - startedAt) / 1000);
    },
  };
}
