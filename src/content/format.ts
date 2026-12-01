import type { Lang } from '../i18n';
import type { Localized } from './profile';

const MONTHS: Record<Lang, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
};

export function localize(value: Localized, lang: Lang): string {
  return value[lang];
}

/** `YYYY` stays as is; `YYYY-MM` becomes "Mon YYYY" in the given language. */
function formatDate(value: string, lang: Lang): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const month = MONTHS[lang][Number(match[2]) - 1];
  return month ? `${month} ${match[1]}` : value;
}

/** Formats a profile period, e.g. "2020 – 2021" or "Mar 2026 – Present". */
export function formatPeriod(
  period: { from: string; to: string | null },
  lang: Lang,
  presentLabel: string,
): string {
  const to = period.to === null ? presentLabel : formatDate(period.to, lang);
  return `${formatDate(period.from, lang)} – ${to}`;
}
