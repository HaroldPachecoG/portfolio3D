import es from './es.json';
import en from './en.json';

export type Lang = 'es' | 'en';
export const LANGS: readonly Lang[] = ['es', 'en'];
export const STORAGE_KEY = 'portfolio3d.lang';

export type Dictionary = { [key: string]: string | Dictionary };

/** Minimal storage surface so tests can inject fakes (and browsers can block access). */
export type LangStorage = Pick<Storage, 'getItem' | 'setItem'>;

const DICTIONARIES: Record<Lang, Dictionary> = { es, en };

export function isLang(value: unknown): value is Lang {
  return value === 'es' || value === 'en';
}

/** Resolves a dot-separated key; returns the key itself when it is missing or not a leaf. */
export function translate(dict: Dictionary, key: string): string {
  let node: string | Dictionary | undefined = dict;
  for (const part of key.split('.')) {
    if (typeof node !== 'object') return key;
    node = node[part];
  }
  return typeof node === 'string' ? node : key;
}

/** Stored choice wins; otherwise any es* browser language maps to Spanish, everything else to English. */
export function resolveInitialLang(
  stored: string | null,
  navigatorLanguage: string | undefined,
): Lang {
  if (isLang(stored)) return stored;
  return navigatorLanguage?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function readStoredLang(storage: LangStorage | null): Lang | null {
  try {
    const value = storage?.getItem(STORAGE_KEY) ?? null;
    return isLang(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredLang(storage: LangStorage | null, lang: Lang): void {
  try {
    storage?.setItem(STORAGE_KEY, lang);
  } catch {
    // Storage may be blocked (private mode, disabled site data); the choice just won't persist.
  }
}

export interface I18nOptions {
  storage: LangStorage | null;
  navigatorLanguage: string | undefined;
  /** Element whose `lang` attribute mirrors the active language (normally <html>). */
  root: { lang: string } | null;
}

export interface I18n {
  getLang(): Lang;
  setLang(lang: Lang): void;
  t(key: string): string;
  /** Subscribes to language changes; returns an unsubscribe function. */
  onChange(listener: (lang: Lang) => void): () => void;
}

export function createI18n(options: I18nOptions): I18n {
  const { storage, root } = options;
  const listeners = new Set<(lang: Lang) => void>();
  let lang = resolveInitialLang(readStoredLang(storage), options.navigatorLanguage);
  if (root) root.lang = lang;

  return {
    getLang: () => lang,
    setLang(next) {
      if (next === lang) return;
      lang = next;
      writeStoredLang(storage, next);
      if (root) root.lang = next;
      for (const listener of [...listeners]) listener(next);
    },
    t: (key) => translate(DICTIONARIES[lang], key),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function browserStorage(): LangStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** App-wide instance bound to the browser environment. */
export const i18n: I18n = createI18n({
  storage: browserStorage(),
  navigatorLanguage: typeof navigator === 'undefined' ? undefined : navigator.language,
  root: typeof document === 'undefined' ? null : document.documentElement,
});

export const t = (key: string): string => i18n.t(key);
