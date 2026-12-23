// Starts the app and switches between the three screens.
import './style.css';
import type { Result, Settings } from './engine/types';
import { addHistory, bestFor, load, saveSettings } from './storage';
import { renderResults } from './ui/results';
import { renderSetup } from './ui/setup';
import { renderTest } from './ui/test';

let root = document.querySelector<HTMLElement>('#app')!;

/** Swaps #app for an empty copy, so listeners from the last screen are dropped. */
function clearRoot(): HTMLElement {
  const fresh = root.cloneNode(false) as HTMLElement;
  root.replaceWith(fresh);
  root = fresh;
  return fresh;
}

function showSetup(): void {
  const { settings, history } = load();
  renderSetup(clearRoot(), settings, history, (chosen) => {
    saveSettings(chosen);
    showTest(chosen);
  });
}

function showTest(settings: Settings): void {
  renderTest(clearRoot(), settings, (result) => {
    const previousBest = bestFor(settings, load().history);
    if (result.total > 0) addHistory(settings, result);
    showResults(settings, result, previousBest);
  });
}

function showResults(settings: Settings, result: Result, previousBest: number | null): void {
  renderResults(
    clearRoot(),
    result,
    { previousBest },
    { retry: () => showTest(settings), change: showSetup },
  );
}

showSetup();
