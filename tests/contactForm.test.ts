import { describe, expect, it, vi } from 'vitest';
import {
  CONTACT_FORM_NAME,
  CONTACT_LIMITS,
  encodeContactForm,
  HONEYPOT_FIELD,
  submitContact,
  validateContact,
} from '../src/ui/contactForm';

const valid = { name: 'Ada', email: 'ada@example.com', message: 'Hello there, nice portfolio!' };

describe('validateContact', () => {
  it('accepts complete values', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it('requires every field, ignoring surrounding whitespace', () => {
    expect(validateContact({ name: ' ', email: '', message: '\n' })).toEqual({
      name: 'form.errors.required',
      email: 'form.errors.required',
      message: 'form.errors.required',
    });
  });

  it('rejects malformed email addresses', () => {
    for (const email of ['ada', 'ada@', '@example.com', 'ada@example', 'a da@example.com']) {
      expect(validateContact({ ...valid, email }).email, email).toBe('form.errors.email');
    }
  });

  it('rejects values over the length limits', () => {
    const errors = validateContact({
      name: 'x'.repeat(CONTACT_LIMITS.name + 1),
      email: valid.email,
      message: 'y'.repeat(CONTACT_LIMITS.message + 1),
    });
    expect(errors).toEqual({ name: 'form.errors.tooLong', message: 'form.errors.tooLong' });
  });
});

describe('encodeContactForm', () => {
  it('encodes a Netlify Forms submission with the form name and honeypot', () => {
    const body = encodeContactForm({ ...valid, message: 'a&b=c 100%' });
    const params = new URLSearchParams(body);
    expect(params.get('form-name')).toBe(CONTACT_FORM_NAME);
    expect(params.get(HONEYPOT_FIELD)).toBe('');
    expect(params.get('name')).toBe('Ada');
    expect(params.get('email')).toBe('ada@example.com');
    expect(params.get('message')).toBe('a&b=c 100%');
    expect(body).not.toContain('a&b=c');
  });

  it('trims values and forwards a filled honeypot so Netlify can drop the spam', () => {
    const params = new URLSearchParams(
      encodeContactForm({ name: '  Ada ', email: ' ada@example.com ', message: ' hi ' }, 'bot'),
    );
    expect(params.get('name')).toBe('Ada');
    expect(params.get('email')).toBe('ada@example.com');
    expect(params.get('message')).toBe('hi');
    expect(params.get(HONEYPOT_FIELD)).toBe('bot');
  });
});

describe('submitContact', () => {
  it('posts the urlencoded body to the site root', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    await expect(submitContact('form-name=contact', fetchMock)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'form-name=contact',
    });
  });

  it('reports failures without throwing', async () => {
    const failing = vi.fn(async () => new Response(null, { status: 500 }));
    await expect(submitContact('x', failing)).resolves.toBe(false);
    const offline = vi.fn(async () => {
      throw new TypeError('network down');
    });
    await expect(submitContact('x', offline)).resolves.toBe(false);
  });
});
