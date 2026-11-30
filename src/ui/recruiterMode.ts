import type { ProjectCard } from '../content/github';
import { profile } from '../content/profile';
import type { I18n } from '../i18n';
import { createContactForm } from './contactForm';
import { h } from './dom';
import { createLanguageToggle } from './languageToggle';
import { buildRecruiterDoc, CONTACT_SECTION_ID, type VChild } from './recruiterContent';

/** Renders the content tree with text nodes only (no innerHTML). */
function toDom(node: VChild): Node {
  if (typeof node === 'string') return document.createTextNode(node);
  return h(node.tag, node.attrs ?? {}, ...(node.children ?? []).map(toDom));
}

export interface RecruiterMode {
  open(): void;
  close(): void;
  readonly isOpen: boolean;
}

/**
 * Recruiter Mode (PROPOSAL §4.4, §6.7): the whole profile as flat semantic HTML in the current
 * language, with the contact form. `onBack` returns to the 3D hall; pass null when WebGL is
 * unavailable, which shows a short notice instead of the button.
 */
export function createRecruiterMode(options: {
  i18n: I18n;
  projects: readonly ProjectCard[];
  onBack: (() => void) | null;
}): RecruiterMode {
  const { i18n, onBack } = options;
  const language = createLanguageToggle(i18n);
  const backButton = onBack ? h('button', { type: 'button', className: 'hud__button' }) : null;
  if (backButton && onBack) backButton.addEventListener('click', onBack);
  const notice = onBack ? null : h('p', { className: 'recruiter__notice' });
  const content = h('div', { className: 'recruiter__content' });

  // One form instance survives language changes, so typed text is never lost.
  const form = createContactForm();
  const formTitle = h('h3', { className: 'recruiter__form-title' });
  const formBlock = h('div', { className: 'recruiter__form' }, formTitle, form.element);

  const root = h(
    'main',
    { className: 'recruiter', id: 'recruiter' },
    h('div', { className: 'recruiter__toolbar' }, language.element, backButton),
    notice,
    content,
  );
  root.hidden = true;
  document.body.append(root);

  const render = (): void => {
    const t = (key: string): string => i18n.t(key);
    if (backButton) backButton.textContent = t('recruiter.back');
    if (notice) notice.textContent = t('recruiter.noWebgl');
    root.setAttribute('aria-label', t('recruiter.title'));
    formTitle.textContent = t('form.title');
    form.localize(t);
    const doc = toDom(
      buildRecruiterDoc({ profile, projects: options.projects, lang: i18n.getLang(), t }),
    ) as HTMLElement;
    doc.querySelector(`#${CONTACT_SECTION_ID}`)?.append(formBlock);
    content.replaceChildren(doc);
  };

  let open = false;
  i18n.onChange(() => {
    if (open) render();
  });

  return {
    open() {
      if (open) return;
      open = true;
      render();
      root.hidden = false;
      document.body.classList.add('recruiter-open');
      root.scrollTop = 0;
      root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    },
    close() {
      if (!open) return;
      open = false;
      root.hidden = true;
      document.body.classList.remove('recruiter-open');
    },
    get isOpen() {
      return open;
    },
  };
}
