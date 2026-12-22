// Setup screen: choose operations, level and time, or pick a preset.
import { LEVELS, OP_NAME, OP_SYMBOL, OPS, PRESETS, TIME_OPTIONS } from '../config';
import type { Op, Settings } from '../engine/types';
import type { HistoryEntry } from '../storage';

export function formatDuration(sec: number): string {
  return sec < 60 ? `${sec} s` : `${sec / 60} min`;
}

export function renderSetup(
  root: HTMLElement,
  initial: Settings,
  history: readonly HistoryEntry[],
  onStart: (settings: Settings) => void,
): void {
  let settings: Settings = { ...initial, ops: [...initial.ops] };

  root.innerHTML = `
    <section class="screen setup">
      <header>
        <h1>Mental Maths</h1>
        <p class="lede">Answer as many as you can before the clock runs out.</p>
      </header>

      <div class="group">
        <h2>Presets</h2>
        <div class="presets">
          ${PRESETS.map(
            (p) => `
            <button type="button" class="preset" data-preset="${p.id}">
              <strong>${p.name}</strong><span>${p.description}</span>
            </button>`,
          ).join('')}
        </div>
      </div>

      <div class="group">
        <h2>Operations</h2>
        <div class="chips">
          ${OPS.map(
            (op) => `
            <label class="chip">
              <input type="checkbox" name="op" value="${op}" />
              <span><b>${OP_SYMBOL[op]}</b> ${OP_NAME[op]}</span>
            </label>`,
          ).join('')}
        </div>
      </div>

      <div class="group">
        <h2>Level</h2>
        <div class="chips">
          ${LEVELS.map(
            (l) => `
            <label class="chip">
              <input type="radio" name="level" value="${l.id}" />
              <span><b>${l.id}</b> ${l.name}</span>
            </label>`,
          ).join('')}
        </div>
      </div>

      <div class="group">
        <h2>Time</h2>
        <div class="chips">
          ${TIME_OPTIONS.map(
            (t) => `
            <label class="chip">
              <input type="radio" name="time" value="${t}" />
              <span>${formatDuration(t)}</span>
            </label>`,
          ).join('')}
        </div>
      </div>

      <button type="button" class="primary start">Start</button>
      <p class="error" role="alert" hidden>Pick at least one operation.</p>

      ${renderRecent(history)}
    </section>
  `;

  const startBtn = root.querySelector<HTMLButtonElement>('.start')!;
  const error = root.querySelector<HTMLParagraphElement>('.error')!;

  const sync = () => {
    root.querySelectorAll<HTMLInputElement>('input[name="op"]').forEach((el) => {
      el.checked = settings.ops.includes(el.value as Op);
    });
    root.querySelectorAll<HTMLInputElement>('input[name="level"]').forEach((el) => {
      el.checked = Number(el.value) === settings.level;
    });
    root.querySelectorAll<HTMLInputElement>('input[name="time"]').forEach((el) => {
      el.checked = Number(el.value) === settings.durationSec;
    });
    const valid = settings.ops.length > 0;
    startBtn.disabled = !valid;
    error.hidden = valid;
  };

  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS.find((p) => p.id === btn.dataset.preset)!;
      settings = { ...preset.settings, ops: [...preset.settings.ops] };
      sync();
    });
  });

  root.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === 'op') {
      settings.ops = OPS.filter((op) =>
        root.querySelector<HTMLInputElement>(`input[name="op"][value="${op}"]`)!.checked,
      );
    } else if (el.name === 'level') {
      settings.level = Number(el.value);
    } else if (el.name === 'time') {
      settings.durationSec = Number(el.value);
    }
    sync();
  });

  startBtn.addEventListener('click', () => {
    if (settings.ops.length > 0) onStart(settings);
  });

  sync();
  startBtn.focus();
}

function renderRecent(history: readonly HistoryEntry[]): string {
  if (history.length === 0) return '';
  const rows = history
    .slice(-5)
    .reverse()
    .map((h) => {
      const date = new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const ops = h.settings.ops.map((op) => OP_SYMBOL[op]).join(' ');
      return `<li><span>${date}</span><span>${ops} · L${h.settings.level} · ${formatDuration(h.settings.durationSec)}</span><span><b>${h.correct}</b>/${h.total}</span></li>`;
    })
    .join('');
  return `<div class="group recent"><h2>Recent</h2><ul>${rows}</ul></div>`;
}
