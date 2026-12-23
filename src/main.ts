// Starts the app and switches between the three screens.
import './style.css';
import { DEFAULT_SETTINGS } from './config';
import type { Result, Settings } from './engine/types';
import { renderResults } from './ui/results';
import { renderSetup } from './ui/setup';
import { renderTest } from './ui/test';

let root = document.querySelector<HTMLElement>('#app')!;
let settings: Settings = DEFAULT_SETTINGS;

/** Swaps #app for an empty copy, so listeners from the last screen are dropped. */
function clearRoot(): HTMLElement {
  const fresh = root.cloneNode(false) as HTMLElement;
  root.replaceWith(fresh);
  root = fresh;
  return fresh;
}

function showSetup(): void {
  renderSetup(clearRoot(), settings, (chosen) => {
    settings = chosen;
    showTest(chosen);
  });
}

function showTest(chosen: Settings): void {
  renderTest(clearRoot(), chosen, (result) => showResults(chosen, result));
}

function showResults(chosen: Settings, result: Result): void {
  renderResults(
    clearRoot(),
    result,
    { previousBest: null },
    { retry: () => showTest(chosen), change: showSetup },
  );
}

showSetup();
