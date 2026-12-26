// Test screen: the question, an answer box, the countdown and progress.
import { createSession } from '../engine/session';
import type { Result, Settings } from '../engine/types';

const TICK_MS = 100;

function formatClock(ms: number, roundUp: boolean): string {
  const total = roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function renderTest(
  root: HTMLElement,
  settings: Settings,
  onFinish: (result: Result) => void,
): void {
  const session = createSession(settings);

  root.innerHTML = `
    <section class="screen test">
      <div class="bar" aria-hidden="true"><div class="bar-fill"></div></div>
      <div class="test-meta">
        <span class="clock" role="timer"></span>
        <span class="progress"></span>
        <button type="button" class="link end">End <kbd>Esc</kbd></button>
      </div>
      <form class="answer-form" autocomplete="off" novalidate>
        <label for="answer" class="question" aria-live="polite"></label>
        <input id="answer" name="answer" type="text" inputmode="decimal"
               enterkeyhint="next" autocomplete="off" autocorrect="off"
               autocapitalize="off" spellcheck="false" />
        <button type = "submit" class = "primary submit">Submit</button>
        <p class="hint">Enter to submit · empty to skip · 2.5 or 2,5</p>
      </form>
      <p class="tally"><b class="score">0</b> correct</p>
    </section>
  `;

  const fill = root.querySelector<HTMLDivElement>('.bar-fill')!;
  const clock = root.querySelector<HTMLSpanElement>('.clock')!;
  const progress = root.querySelector<HTMLSpanElement>('.progress')!;
  const score = root.querySelector<HTMLElement>('.score')!;
  const form = root.querySelector<HTMLFormElement>('.answer-form')!;
  const question = root.querySelector<HTMLLabelElement>('.question')!;
  const input = root.querySelector<HTMLInputElement>('#answer')!;

  let done = false;
  let correct = 0;

  const showQuestion = () => {
    question.textContent = `${session.current().text} =`;
    const n = session.answered();
    progress.textContent =
      settings.questions !== null ? `${n + 1} / ${settings.questions}` : `${n} answered`;
  };

  const tick = () => {
    const left = session.remainingMs();
    if (left !== null && settings.timeSec !== null) {
      clock.textContent = formatClock(left, true);
      fill.style.transform = `scaleX(${left / (settings.timeSec * 1000)})`;
      fill.classList.toggle('low', left <= 10_000);
    } else {
      clock.textContent = formatClock(session.elapsedMs(), false);
      fill.style.transform = `scaleX(${1 - session.answered() / settings.questions!})`;
    }
    if (session.isOver()) end();
  };

  const end = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    onFinish(session.finish());
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (done) return;
    const answer = session.submit(input.value);
    if (!answer) return end();
    if (answer.correct) correct++;
    score.textContent = String(correct);
    form.classList.remove('right', 'wrong');
    void form.offsetWidth; // restart the flash animation
    form.classList.add(answer.correct ? 'right' : 'wrong');
    input.value = '';
    input.focus();
    if (session.isOver()) return end();
    showQuestion();
    tick();
  });

  // Esc ends the test from anywhere on this screen.
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      end();
    }
  });

  root.querySelector<HTMLButtonElement>('.end')!.addEventListener('click', end);

  const timer = window.setInterval(tick, TICK_MS);
  showQuestion();
  tick();
  input.focus();
}
