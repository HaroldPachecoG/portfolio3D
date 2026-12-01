import type { I18n, Lang } from '../i18n';
import { h } from './dom';

export interface PanelContext {
  lang: Lang;
  t: (key: string) => string;
}

export interface PanelView {
  /** Small label above the title (zone name, level...). */
  kicker?: string;
  title: string;
  body: Node[];
}

/** Renders panel content for the current language; called again when the language changes. */
export type PanelContent = (ctx: PanelContext) => PanelView;

export interface Panel {
  open(content: PanelContent): void;
  close(): void;
  readonly isOpen: boolean;
  dispose(): void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal overlay (PROPOSAL §4.3, §6.7): role="dialog" with aria-modal, labelled by
 * its title, focus trapped inside, closed by Esc, the close button or a backdrop click, and
 * focus returned to where it was. `onOpenChange` lets the game pause player input.
 */
export function createPanel(
  root: HTMLElement,
  i18n: I18n,
  options: { onOpenChange?: (open: boolean) => void } = {},
): Panel {
  const kicker = h('p', { className: 'panel__kicker' });
  const title = h('h2', { className: 'panel__title', id: 'panel-title' });
  const closeButton = h('button', { className: 'panel__close', type: 'button' }, '×');
  const body = h('div', { className: 'panel__body' });
  const dialog = h(
    'div',
    {
      className: 'panel',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'panel-title',
      tabindex: '-1',
    },
    h('header', { className: 'panel__header' }, h('div', {}, kicker, title), closeButton),
    body,
  );
  const backdrop = h('div', { className: 'panel-backdrop' }, dialog);
  backdrop.hidden = true;
  root.append(backdrop);

  let content: PanelContent | null = null;
  let returnFocus: Element | null = null;

  const render = (): void => {
    closeButton.setAttribute('aria-label', i18n.t('panel.close'));
    if (!content) return;
    const view = content({ lang: i18n.getLang(), t: (key) => i18n.t(key) });
    kicker.textContent = view.kicker ?? '';
    kicker.hidden = !view.kicker;
    title.textContent = view.title;
    body.replaceChildren(...view.body);
  };
  render();
  const unsubscribe = i18n.onChange(render);

  const focusables = (): HTMLElement[] =>
    [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hidden);

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusables();
    if (items.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    const outside = !dialog.contains(active) || active === dialog;
    if (event.shiftKey && (active === first || outside)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || outside)) {
      event.preventDefault();
      first.focus();
    }
  };

  function close(): void {
    if (!content) return;
    content = null;
    backdrop.hidden = true;
    body.replaceChildren();
    document.removeEventListener('keydown', onKeyDown, true);
    options.onOpenChange?.(false);
    if (returnFocus instanceof HTMLElement && returnFocus.isConnected) {
      returnFocus.focus({ preventScroll: true });
    }
    returnFocus = null;
  }

  closeButton.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  return {
    open(next) {
      const wasOpen = content !== null;
      content = next;
      render();
      body.scrollTop = 0;
      if (wasOpen) return;
      returnFocus = document.activeElement;
      backdrop.hidden = false;
      document.addEventListener('keydown', onKeyDown, true);
      options.onOpenChange?.(true);
      dialog.focus({ preventScroll: true });
    },
    close,
    get isOpen() {
      return content !== null;
    },
    dispose() {
      close();
      unsubscribe();
      backdrop.remove();
    },
  };
}
