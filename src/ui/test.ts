// Test screen: the question, an answer box and the countdown.
import { createSession } from '../engine/session';
import type { Result, Settings } from '../engine/types';

const TICK_MS = 100;

function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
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
        <span class="clock" aria-label="Time left"></span>
        <span class="tally"><b class="score">0</b> correct</span>
        <button type="button" class="link end">End test</button>
      </div>
      <form class="answer-form" autocomplete="off">
        <label for="answer" class="question" aria-live="polite"></label>
        <input id="answer" name="answer" type="text" inputmode="numeric"
               pattern="-?[0-9]*" enterkeyhint="next" autocomplete="off" />
        <p class="hint">Press Enter to submit · leave blank to skip</p>
      </form>
    </section>
  `;

  const fill = root.querySelector<HTMLDivElement>('.bar-fill')!;
  const clock = root.querySelector<HTMLSpanElement>('.clock')!;
  const score = root.querySelector<HTMLElement>('.score')!;
  const form = root.querySelector<HTMLFormElement>('.answer-form')!;
  const question = root.querySelector<HTMLLabelElement>('.question')!;
  const input = root.querySelector<HTMLInputElement>('#answer')!;
  const totalMs = settings.durationSec * 1000;

  let done = false;
  let correct = 0;

  const showQuestion = () => {
    question.textContent = `${session.current().text} =`;
  };

  const tick = () => {
    const left = session.remainingMs();
    clock.textContent = formatClock(left);
    fill.style.transform = `scaleX(${left / totalMs})`;
    fill.classList.toggle('low', left <= 10_000);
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
    showQuestion();
  });

  root.querySelector<HTMLButtonElement>('.end')!.addEventListener('click', end);

  const timer = window.setInterval(tick, TICK_MS);
  showQuestion();
  tick();
  input.focus();
}
