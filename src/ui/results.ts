// Results screen: score, speed, breakdown by operation, and every miss.
import { OP_NAME, OP_SYMBOL, OPS } from '../config';
import { formatNumber } from '../engine/score';
import type { Question, Result } from '../engine/types';

export interface ResultsActions {
  retry: () => void;
  change: () => void;
}

export interface ResultsOptions {
  /** Best correct count for the same settings before this run, if any. */
  previousBest: number | null;
  /** A shortcut for a missed question. */
  tip?: (q: Question) => string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Escapes text for HTML (the user's typed answer is shown back). */
function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function renderResults(
  root: HTMLElement,
  result: Result,
  options: ResultsOptions,
  actions: ResultsActions,
): void {
  const { previousBest, tip } = options;
  const isBest = previousBest !== null && result.correct > previousBest;
  const bestLine =
    previousBest === null
      ? 'First run with these settings.'
      : isBest
        ? `New best! Previous best was ${previousBest}.`
        : `Your best with these settings: ${previousBest}.`;

  const breakdown = OPS.filter((op) => result.byOp[op].total > 0)
    .map((op) => {
      const s = result.byOp[op];
      return `<li><span><b>${OP_SYMBOL[op]}</b> ${OP_NAME[op]}</span><span>${s.correct} / ${s.total}</span></li>`;
    })
    .join('');

  const misses = result.misses
    .map((m) => {
      const q = m.question;
      const said = m.given === null ? 'skipped' : `you said ${esc(m.given)}`;
      return `
        <li>
          <div class="miss-q"><b>${q.text} = ${formatNumber(q.answer)}</b><span>${said}</span></div>
          ${tip ? `<p class="tip">${tip(q)}</p>` : ''}
        </li>`;
    })
    .join('');

  root.innerHTML = `
    <section class="screen results">
      <header>
        <p class="eyebrow">Results</p>
        <h1><span class="big">${result.correct}</span> correct</h1>
        <p class="${isBest ? 'best' : 'muted'}">${bestLine}</p>
      </header>

      <dl class="stats">
        <div><dt>Answered</dt><dd>${result.total}</dd></div>
        <div><dt>Accuracy</dt><dd>${pct(result.accuracy)}</dd></div>
        <div><dt>Per minute</dt><dd>${result.perMinute.toFixed(1)}</dd></div>
        <div><dt>Avg time</dt><dd>${(result.avgMs / 1000).toFixed(1)} s</dd></div>
      </dl>

      ${breakdown ? `<div class="group"><h2>By operation</h2><ul class="breakdown">${breakdown}</ul></div>` : ''}

      <div class="group">
        <h2>${result.misses.length ? `To practise (${result.misses.length})` : 'No misses'}</h2>
        ${
          misses
            ? `<ul class="misses">${misses}</ul>`
            : `<p class="muted">${result.total ? 'Every answer was right. Try a harder level.' : 'No questions answered.'}</p>`
        }
      </div>

      <div class="actions">
        <button type="button" class="primary retry">Go again</button>
        <button type="button" class="secondary change">Change settings</button>
      </div>
    </section>
  `;

  const retry = root.querySelector<HTMLButtonElement>('.retry')!;
  retry.addEventListener('click', actions.retry);
  root.querySelector<HTMLButtonElement>('.change')!.addEventListener('click', actions.change);
  retry.focus();
}
