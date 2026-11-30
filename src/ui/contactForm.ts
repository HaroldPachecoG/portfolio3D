import { h } from './dom';

/**
 * Contact form backed by Netlify Forms (PROPOSAL §4.2 Contact, §6.6, §6.8).
 * Netlify detects the hidden static copy named `contact` in index.html at deploy time; this
 * form posts the same fields with AJAX. The destination email lives only in Netlify's settings.
 */

export const CONTACT_FORM_NAME = 'contact';
export const HONEYPOT_FIELD = 'bot-field';
export const CONTACT_LIMITS = { name: 100, email: 254, message: 5000 } as const;

export interface ContactValues {
  name: string;
  email: string;
  message: string;
}

export type ContactField = keyof ContactValues;
export type ContactError = 'form.errors.required' | 'form.errors.email' | 'form.errors.tooLong';

const FIELDS: readonly ContactField[] = ['name', 'email', 'message'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Field errors as i18n keys; an empty object means the values can be sent. */
export function validateContact(
  values: ContactValues,
): Partial<Record<ContactField, ContactError>> {
  const errors: Partial<Record<ContactField, ContactError>> = {};
  for (const field of FIELDS) {
    const value = values[field].trim();
    if (value === '') errors[field] = 'form.errors.required';
    else if (value.length > CONTACT_LIMITS[field]) errors[field] = 'form.errors.tooLong';
    else if (field === 'email' && !EMAIL_PATTERN.test(value)) errors[field] = 'form.errors.email';
  }
  return errors;
}

/** `application/x-www-form-urlencoded` body Netlify Forms expects, with trimmed values. */
export function encodeContactForm(values: ContactValues, honeypot = ''): string {
  return new URLSearchParams({
    'form-name': CONTACT_FORM_NAME,
    [HONEYPOT_FIELD]: honeypot,
    name: values.name.trim(),
    email: values.email.trim(),
    message: values.message.trim(),
  }).toString();
}

/** Posts the encoded form to the site root; resolves false on HTTP or network errors. */
export async function submitContact(
  body: string,
  fetchImpl: typeof fetch = (...args) => fetch(...args),
): Promise<boolean> {
  try {
    const response = await fetchImpl('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    return response.ok;
  } catch {
    return false;
  }
}

type Status = 'idle' | 'sending' | 'success' | 'error';

const STATUS_KEYS: Record<Status, string | null> = {
  idle: null,
  sending: 'form.sending',
  success: 'form.success',
  error: 'form.error',
};

export interface ContactForm {
  element: HTMLFormElement;
  /** Updates every label and message for the current language (keeps typed values). */
  localize(t: (key: string) => string): void;
}

let formCount = 0;

/**
 * Accessible form: labelled fields, per-field errors linked with aria-describedby,
 * aria-invalid, and a polite live region for sending/success/error states.
 */
export function createContactForm(): ContactForm {
  const prefix = `contact-${++formCount}`;
  let t: (key: string) => string = (key) => key;
  let status: Status = 'idle';
  let errors: Partial<Record<ContactField, ContactError>> = {};

  const controls = {
    name: h('input', {
      id: `${prefix}-name`,
      name: 'name',
      type: 'text',
      autocomplete: 'name',
      maxlength: String(CONTACT_LIMITS.name),
    }),
    email: h('input', {
      id: `${prefix}-email`,
      name: 'email',
      type: 'email',
      autocomplete: 'email',
      inputmode: 'email',
      maxlength: String(CONTACT_LIMITS.email),
    }),
    message: h('textarea', {
      id: `${prefix}-message`,
      name: 'message',
      rows: '5',
      maxlength: String(CONTACT_LIMITS.message),
    }),
  };
  const labels = {} as Record<ContactField, HTMLLabelElement>;
  const errorNodes = {} as Record<ContactField, HTMLParagraphElement>;

  const rows = FIELDS.map((field) => {
    const control = controls[field];
    labels[field] = h('label', { for: control.id });
    errorNodes[field] = h('p', { className: 'form__error', id: `${control.id}-error` });
    errorNodes[field].hidden = true;
    control.setAttribute('aria-describedby', errorNodes[field].id);
    control.required = true;
    return h('div', { className: 'form__row' }, labels[field], control, errorNodes[field]);
  });

  // Honeypot: invisible to people and assistive tech; bots that fill it are dropped by Netlify.
  const honeypot = h('input', { name: HONEYPOT_FIELD, type: 'text', tabindex: '-1' });
  honeypot.autocomplete = 'off';
  const honeypotText = h('span');
  const honeypotRow = h(
    'p',
    { className: 'form__honeypot', 'aria-hidden': 'true' },
    h('label', {}, honeypotText, ' ', honeypot),
  );

  const submit = h('button', { className: 'form__submit', type: 'submit' });
  const statusNode = h('p', { className: 'form__status', role: 'status', 'aria-live': 'polite' });

  const form = h(
    'form',
    { className: 'form', name: CONTACT_FORM_NAME, novalidate: '' },
    honeypotRow,
    ...rows,
    submit,
    statusNode,
  );

  const values = (): ContactValues => ({
    name: controls.name.value,
    email: controls.email.value,
    message: controls.message.value,
  });

  const render = (): void => {
    labels.name.textContent = t('form.name');
    labels.email.textContent = t('form.email');
    labels.message.textContent = t('form.message');
    honeypotText.textContent = t('form.honeypot');
    submit.textContent = t(status === 'sending' ? 'form.sending' : 'form.send');
    submit.disabled = status === 'sending';
    for (const field of FIELDS) {
      const error = errors[field];
      errorNodes[field].textContent = error ? t(error) : '';
      errorNodes[field].hidden = !error;
      controls[field].setAttribute('aria-invalid', error ? 'true' : 'false');
    }
    const key = STATUS_KEYS[status];
    statusNode.textContent = key ? t(key) : '';
    statusNode.dataset.state = status;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (status === 'sending') return;
    errors = validateContact(values());
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      status = 'idle';
      render();
      controls[firstInvalid].focus();
      return;
    }
    status = 'sending';
    render();
    void submitContact(encodeContactForm(values(), honeypot.value)).then((ok) => {
      status = ok ? 'success' : 'error';
      if (ok) form.reset();
      render();
    });
  });

  // Clear a field's error as soon as it is edited.
  for (const field of FIELDS) {
    controls[field].addEventListener('input', () => {
      if (!errors[field]) return;
      delete errors[field];
      render();
    });
  }

  return {
    element: form,
    localize(next) {
      t = next;
      render();
    },
  };
}
