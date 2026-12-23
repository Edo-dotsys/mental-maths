// Setup screen: choose operations, level and limits, or pick a preset.
import { LEVELS, OP_NAME, OP_SYMBOL, OPS, PRESETS, QUESTION_OPTIONS, TIME_OPTIONS } from '../config';
import type { Op, Settings } from '../engine/types';
import type { HistoryEntry } from '../storage';

function renderRecent(history: readonly HistoryEntry[]): string {
  if (history.length === 0) return '';
  const rows = history
    .slice(-5)
    .reverse()
    .map((h) => {
      const date = new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      return `<li><span>${date}</span><span>${describeSettings(h.settings)}</span><span><b>${h.correct}</b> / ${h.total}</span></li>`;
    })
    .join('');
  return `<div class="group recent"><h2>Recent</h2><ul>${rows}</ul></div>`;
}

export function formatTime(sec: number | null): string {
  if (sec === null) return 'No limit';
  return sec < 60 ? `${sec} s` : `${sec / 60} min`;
}

export function formatQuestions(n: number | null): string {
  return n === null ? 'No limit' : `${n}`;
}

/** Short description of settings, e.g. "+ − × · Medium · 2 min". */
export function describeSettings(s: Settings): string {
  const level = LEVELS.find((l) => l.id === s.level)?.name ?? '';
  const limits = [
    s.timeSec !== null ? formatTime(s.timeSec) : '',
    s.questions !== null ? `${s.questions} questions` : '',
  ]
    .filter(Boolean)
    .join(' or ');
  return `${s.ops.map((op) => OP_SYMBOL[op]).join(' ')} · ${level} · ${limits}`;
}

const optionValue = (v: number | null) => (v === null ? 'none' : String(v));
const readOption = (v: string) => (v === 'none' ? null : Number(v));

export function renderSetup(
  root: HTMLElement,
  initial: Settings,
  history: readonly HistoryEntry[],
  onStart: (settings: Settings) => void,
): void {
  let settings: Settings = { ...initial, ops: [...initial.ops] };

  const chips = (name: string, type: 'radio' | 'checkbox', items: { value: string; label: string }[]) =>
    `<div class="chips" role="group">${items
      .map(
        (i) => `
        <label class="chip">
          <input type="${type}" name="${name}" value="${i.value}" />
          <span>${i.label}</span>
        </label>`,
      )
      .join('')}</div>`;

  root.innerHTML = `
    <section class="screen setup">
      <header>
        <h1>Mental Maths</h1>
        <p class="lede">Answer as many as you can. Every miss comes with a shortcut.</p>
      </header>

      <div class="group">
        <h2 id="h-presets">Presets</h2>
        <div class="presets" aria-labelledby="h-presets">
          ${PRESETS.map(
            (p) => `
            <button type="button" class="preset" data-preset="${p.id}">
              <strong>${p.name}</strong><span>${p.description}</span>
            </button>`,
          ).join('')}
        </div>
      </div>

      <fieldset class="group">
        <legend>Operations</legend>
        ${chips(
          'op',
          'checkbox',
          OPS.map((op) => ({ value: op, label: `<b>${OP_SYMBOL[op]}</b> ${OP_NAME[op]}` })),
        )}
      </fieldset>

      <fieldset class="group">
        <legend>Level</legend>
        ${chips(
          'level',
          'radio',
          LEVELS.map((l) => ({ value: String(l.id), label: l.name })),
        )}
      </fieldset>

      <fieldset class="group">
        <legend>Time</legend>
        ${chips(
          'time',
          'radio',
          TIME_OPTIONS.map((t) => ({ value: optionValue(t), label: formatTime(t) })),
        )}
      </fieldset>

      <fieldset class="group">
        <legend>Questions</legend>
        ${chips(
          'questions',
          'radio',
          QUESTION_OPTIONS.map((n) => ({ value: optionValue(n), label: formatQuestions(n) })),
        )}
      </fieldset>

      <button type="button" class="primary start">Start</button>
      <p class="error" role="alert"></p>

      ${renderRecent(history)}
    </section>
  `;

  const startBtn = root.querySelector<HTMLButtonElement>('.start')!;
  const error = root.querySelector<HTMLParagraphElement>('.error')!;
  const inputs = (name: string) => root.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`);

  const problem = (): string =>
    settings.ops.length === 0
      ? 'Pick at least one operation.'
      : settings.timeSec === null && settings.questions === null
        ? 'Set a time limit, a question limit, or both.'
        : '';

  const sync = () => {
    inputs('op').forEach((el) => (el.checked = settings.ops.includes(el.value as Op)));
    inputs('level').forEach((el) => (el.checked = Number(el.value) === settings.level));
    inputs('time').forEach((el) => (el.checked = readOption(el.value) === settings.timeSec));
    inputs('questions').forEach((el) => (el.checked = readOption(el.value) === settings.questions));
    const message = problem();
    startBtn.disabled = message !== '';
    error.textContent = message;
  };

  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS.find((p) => p.id === btn.dataset.preset)!;
      settings = { ...preset.settings, ops: [...preset.settings.ops] };
      sync();
      startBtn.focus();
    });
  });

  root.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === 'op') {
      settings.ops = OPS.filter((op) => [...inputs('op')].some((i) => i.value === op && i.checked));
    } else if (el.name === 'level') {
      settings.level = Number(el.value);
    } else if (el.name === 'time') {
      settings.timeSec = readOption(el.value);
    } else if (el.name === 'questions') {
      settings.questions = readOption(el.value);
    }
    sync();
  });

  startBtn.addEventListener('click', () => {
    if (problem() === '') onStart({ ...settings, ops: [...settings.ops] });
  });

  sync();
  startBtn.focus();
}
