import type { I18n } from '../i18n';
import type { PanelContent, PanelContext } from '../ui/panel';
import type { Vec2 } from '../world/layout';

/** Something the player can walk up to and open (PROPOSAL §4.3). */
export interface Interactable {
  id: string;
  /** Point on the floor the player must be near. */
  position: Vec2;
  /** Activation distance from `position`. */
  radius: number;
  /** i18n key naming the thing in the prompt (usually the zone name). */
  labelKey: string;
  /** Optional localized detail appended to the prompt label (company, category...). */
  detail?: (ctx: PanelContext) => string;
  /** Builds the panel content shown on interaction. */
  open(): PanelContent;
}

/** The closest item whose radius contains `p`, or null when none is in range. */
export function selectNearest<T extends { position: Vec2; radius: number }>(
  items: readonly T[],
  p: Vec2,
): T | null {
  let best: T | null = null;
  let bestDistance = Infinity;
  for (const item of items) {
    const distance = Math.hypot(item.position.x - p.x, item.position.z - p.z);
    if (distance <= item.radius && distance < bestDistance) {
      best = item;
      bestDistance = distance;
    }
  }
  return best;
}

export interface Prompt {
  /** Shows the prompt for `target`, or hides it for null. Cheap to call every frame. */
  show(target: Interactable | null): void;
  dispose(): void;
}

/**
 * On-screen interaction prompt: "Press E · About Me" on desktop, "Tap · About Me" on touch.
 * It is a real button, so tapping or clicking it also interacts.
 */
export function createPrompt(
  root: HTMLElement,
  i18n: I18n,
  options: { touch: boolean; onActivate: () => void },
): Prompt {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'prompt';
  button.hidden = true;
  const action = document.createElement('span');
  action.className = 'prompt__action';
  const label = document.createElement('span');
  label.className = 'prompt__label';
  button.append(action, label);
  root.append(button);
  button.addEventListener('click', options.onActivate);

  let current: Interactable | null = null;

  const render = (): void => {
    if (!current) return;
    const ctx: PanelContext = { lang: i18n.getLang(), t: (key) => i18n.t(key) };
    const detail = current.detail?.(ctx);
    action.textContent = i18n.t(options.touch ? 'prompt.tap' : 'prompt.interact');
    label.textContent = detail
      ? `${i18n.t(current.labelKey)} · ${detail}`
      : i18n.t(current.labelKey);
  };
  const unsubscribe = i18n.onChange(render);

  return {
    show(target) {
      if (target === current) return;
      current = target;
      button.hidden = target === null;
      render();
    },
    dispose() {
      unsubscribe();
      button.remove();
    },
  };
}
