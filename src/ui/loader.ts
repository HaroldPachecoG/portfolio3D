import { LoadingManager } from 'three';
import type { I18n } from '../i18n';

/** Clamps progress to [0, 1] and never lets it move backwards. */
export function nextProgress(current: number, requested: number): number {
  const value = Number.isFinite(requested) ? Math.min(Math.max(requested, 0), 1) : current;
  return Math.max(current, value);
}

export interface Loader {
  /** three.js loading manager; asset loads registered here advance the bar. */
  manager: LoadingManager;
  /** Advances the bar for code-built stages (0..1). */
  setProgress(value: number): void;
  /** Fills the bar, shows the ready label and fades the overlay out. Resolves when removed. */
  complete(): Promise<void>;
}

const FADE_MS = 600;

/** "INSERT COIN" loading overlay (PROPOSAL §5) with an accessible progress bar. */
export function createLoader(root: HTMLElement, i18n: I18n): Loader {
  const overlay = document.createElement('div');
  overlay.className = 'loader';
  overlay.innerHTML = `
    <p class="loader__player"></p>
    <h1 class="loader__title"></h1>
    <div class="loader__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="loader__fill"></div>
    </div>
    <p class="loader__label" aria-live="polite"></p>
  `;
  root.append(overlay);

  const player = overlay.querySelector<HTMLElement>('.loader__player')!;
  const title = overlay.querySelector<HTMLElement>('.loader__title')!;
  const bar = overlay.querySelector<HTMLElement>('.loader__bar')!;
  const fill = overlay.querySelector<HTMLElement>('.loader__fill')!;
  const label = overlay.querySelector<HTMLElement>('.loader__label')!;

  let progress = 0;
  let done = false;

  const render = (): void => {
    const percent = Math.round(progress * 100);
    player.textContent = i18n.t('loader.player');
    title.textContent = i18n.t('loader.insertCoin');
    bar.setAttribute('aria-valuenow', String(percent));
    bar.setAttribute('aria-label', i18n.t('loader.loading'));
    fill.style.width = `${percent}%`;
    label.textContent = done ? i18n.t('loader.ready') : `${i18n.t('loader.loading')} ${percent}%`;
  };

  const setProgress = (value: number): void => {
    progress = nextProgress(progress, value);
    render();
  };

  const unsubscribe = i18n.onChange(render);

  const manager = new LoadingManager();
  manager.onProgress = (_url, loaded, total) => {
    if (total > 0) setProgress(loaded / total);
  };

  render();

  return {
    manager,
    setProgress,
    complete() {
      done = true;
      setProgress(1);
      return new Promise((resolve) => {
        const finish = (): void => {
          unsubscribe();
          overlay.remove();
          resolve();
        };
        requestAnimationFrame(() => {
          overlay.classList.add('loader--hidden');
          // transitionend may never fire (reduced motion, hidden tab); a timer guarantees removal.
          window.setTimeout(finish, FADE_MS + 50);
        });
      });
    },
  };
}
