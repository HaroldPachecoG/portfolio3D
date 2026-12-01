import { describe, expect, it } from 'vitest';
import { profile } from '../src/content/profile';

type LocalizedLike = { es: unknown; en: unknown };

function isLocalized(value: unknown): value is LocalizedLike {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort();
  return keys.length === 2 && keys[0] === 'en' && keys[1] === 'es';
}

/** Collects every { es, en } object found anywhere in the value, with its path. */
function collectLocalized(value: unknown, path = 'profile'): [string, LocalizedLike][] {
  if (isLocalized(value)) return [[path, value]];
  if (Array.isArray(value))
    return value.flatMap((item, i) => collectLocalized(item, `${path}[${i}]`));
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => collectLocalized(item, `${path}.${key}`));
  }
  return [];
}

describe('profile content', () => {
  it('has non-empty Spanish and English text for every localized field', () => {
    const fields = collectLocalized(profile);
    expect(fields.length).toBeGreaterThan(20);
    for (const [path, field] of fields) {
      expect(typeof field.es, `${path}.es`).toBe('string');
      expect(typeof field.en, `${path}.en`).toBe('string');
      expect(String(field.es).trim(), `${path}.es`).not.toBe('');
      expect(String(field.en).trim(), `${path}.en`).not.toBe('');
    }
  });

  it('never contains a phone number', () => {
    const serialized = JSON.stringify(profile);
    expect(serialized).not.toMatch(/\+?\d[\d\s().-]{7,}\d/);
    expect(serialized.toLowerCase()).not.toMatch(/phone|tel[eé]fono|whatsapp|"tel:/);
  });

  it('publishes only the approved contact channels', () => {
    expect(profile.contact).toEqual({
      email: 'haroldypachecog@gmail.com',
      linkedin: 'https://www.linkedin.com/in/haroldypachecog/',
      github: 'https://github.com/H4P0',
    });
  });

  it('lists the five employers in chronological order with the last one current', () => {
    expect(profile.experience.map((job) => job.company)).toEqual([
      'Axity',
      'THT Editorial S.A.S',
      'PRAXIS',
      'LiliPink & Yoi',
      'RedArbor',
    ]);
    const current = profile.experience.filter((job) => job.period.to === null);
    expect(current.map((job) => job.company)).toEqual(['RedArbor']);
    for (const job of profile.experience) {
      expect(job.highlights.length).toBeGreaterThan(0);
      expect(job.stack.length).toBeGreaterThan(0);
    }
  });

  it('has five skill categories with items', () => {
    expect(profile.skills).toHaveLength(5);
    for (const skill of profile.skills) expect(skill.items.length).toBeGreaterThan(0);
  });

  it('has the four hobbies, each listed once', () => {
    const ids = profile.hobbies.map((hobby) => hobby.id).sort();
    expect(ids).toEqual(['games', 'maker', 'music', 'reading']);
  });
});
