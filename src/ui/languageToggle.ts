import { type I18n, type Lang, LANGS } from '../i18n';
import { h } from './dom';

/** Each language is named in its own language, so it is recognizable whatever is active. */
const NATIVE_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

export interface LanguageToggle {
  element: HTMLElement;
  dispose(): void;
}

/** ES / EN switch: a labelled group of toggle buttons with aria-pressed (persisted by i18n). */
export function createLanguageToggle(i18n: I18n): LanguageToggle {
  const buttons = LANGS.map((lang) => {
    const button = h(
      'button',
      { type: 'button', className: 'lang-toggle__button', lang, 'aria-label': NATIVE_NAMES[lang] },
      lang.toUpperCase(),
    );
    button.addEventListener('click', () => i18n.setLang(lang));
    return { lang, button };
  });
  const element = h(
    'div',
    { className: 'lang-toggle', role: 'group' },
    ...buttons.map((b) => b.button),
  );

  const render = (): void => {
    element.setAttribute('aria-label', i18n.t('hud.language'));
    for (const { lang, button } of buttons) {
      button.setAttribute('aria-pressed', String(lang === i18n.getLang()));
    }
  };
  render();
  const unsubscribe = i18n.onChange(render);

  return {
    element,
    dispose() {
      unsubscribe();
      element.remove();
    },
  };
}
