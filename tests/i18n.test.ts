import { describe, expect, it, vi } from 'vitest';
import es from '../src/i18n/es.json';
import en from '../src/i18n/en.json';
import {
  createI18n,
  readStoredLang,
  resolveInitialLang,
  translate,
  writeStoredLang,
} from '../src/i18n/index';

type Dict = { [key: string]: string | Dict };

function flattenKeys(dict: Dict, prefix = ''): string[] {
  return Object.entries(dict).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flattenKeys(value, path);
  });
}

function flattenValues(dict: Dict): string[] {
  return Object.values(dict).flatMap((value) =>
    typeof value === 'string' ? [value] : flattenValues(value),
  );
}

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const throwingStorage = {
  getItem(): string | null {
    throw new Error('blocked');
  },
  setItem(): void {
    throw new Error('blocked');
  },
};

describe('UI dictionaries', () => {
  it('have the same keys in Spanish and English', () => {
    expect(flattenKeys(es).sort()).toEqual(flattenKeys(en).sort());
  });

  it('have no empty strings', () => {
    for (const value of [...flattenValues(es), ...flattenValues(en)]) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('name all six zones', () => {
    const zones = ['about', 'experience', 'skills', 'projects', 'hobbies', 'contact'];
    for (const zone of zones) {
      expect(translate(es, `zones.${zone}`)).not.toBe(`zones.${zone}`);
      expect(translate(en, `zones.${zone}`)).not.toBe(`zones.${zone}`);
    }
  });
});

describe('translate', () => {
  it('resolves nested keys', () => {
    expect(translate({ a: { b: 'hello' } }, 'a.b')).toBe('hello');
  });

  it('returns the key itself when missing', () => {
    expect(translate({ a: { b: 'hello' } }, 'a.c')).toBe('a.c');
    expect(translate({ a: { b: 'hello' } }, 'a')).toBe('a');
  });
});

describe('resolveInitialLang', () => {
  it('prefers a valid stored language', () => {
    expect(resolveInitialLang('en', 'es-CO')).toBe('en');
    expect(resolveInitialLang('es', 'en-US')).toBe('es');
  });

  it('uses Spanish for any es* browser language', () => {
    expect(resolveInitialLang(null, 'es')).toBe('es');
    expect(resolveInitialLang(null, 'es-CO')).toBe('es');
    expect(resolveInitialLang('fr', 'ES-mx')).toBe('es');
  });

  it('falls back to English otherwise', () => {
    expect(resolveInitialLang(null, 'pt-BR')).toBe('en');
    expect(resolveInitialLang(null, undefined)).toBe('en');
  });
});

describe('language storage', () => {
  it('survives storage that throws', () => {
    expect(readStoredLang(throwingStorage)).toBeNull();
    expect(() => writeStoredLang(throwingStorage, 'es')).not.toThrow();
  });

  it('survives missing storage', () => {
    expect(readStoredLang(null)).toBeNull();
    expect(() => writeStoredLang(null, 'en')).not.toThrow();
  });

  it('ignores unknown stored values', () => {
    const storage = new MemoryStorage();
    storage.setItem('portfolio3d.lang', 'de');
    expect(readStoredLang(storage)).toBeNull();
  });
});

describe('createI18n', () => {
  it('starts from the browser language and translates', () => {
    const root = { lang: '' };
    const i18n = createI18n({ storage: new MemoryStorage(), navigatorLanguage: 'es-CO', root });
    expect(i18n.getLang()).toBe('es');
    expect(root.lang).toBe('es');
    expect(i18n.t('zones.contact')).toBe(translate(es, 'zones.contact'));
  });

  it('persists, updates the document language and notifies subscribers', () => {
    const storage = new MemoryStorage();
    const root = { lang: '' };
    const i18n = createI18n({ storage, navigatorLanguage: 'es', root });
    const listener = vi.fn();
    const unsubscribe = i18n.onChange(listener);

    i18n.setLang('en');
    expect(i18n.getLang()).toBe('en');
    expect(root.lang).toBe('en');
    expect(storage.getItem('portfolio3d.lang')).toBe('en');
    expect(listener).toHaveBeenCalledWith('en');
    expect(i18n.t('zones.contact')).toBe(translate(en, 'zones.contact'));

    unsubscribe();
    i18n.setLang('es');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not notify when the language is unchanged', () => {
    const i18n = createI18n({ storage: null, navigatorLanguage: 'en', root: null });
    const listener = vi.fn();
    i18n.onChange(listener);
    i18n.setLang('en');
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps working when storage throws', () => {
    const i18n = createI18n({ storage: throwingStorage, navigatorLanguage: 'en', root: null });
    expect(() => i18n.setLang('es')).not.toThrow();
    expect(i18n.getLang()).toBe('es');
  });
});
