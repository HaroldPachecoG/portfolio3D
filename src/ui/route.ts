/** URL switches for Recruiter Mode (PROPOSAL §4.4): `?mode=recruiter` or `#recruiter`. */

const HASH = '#recruiter';

export function wantsRecruiterMode(location: { search: string; hash: string }): boolean {
  return new URLSearchParams(location.search).get('mode') === 'recruiter' || location.hash === HASH;
}

/**
 * Same-origin path for entering (`#recruiter`) or leaving Recruiter Mode. Leaving drops both
 * switches; other query parameters are kept.
 */
export function routeUrl(current: string, recruiter: boolean): string {
  const url = new URL(current);
  url.searchParams.delete('mode');
  if (recruiter) url.hash = HASH;
  else if (url.hash === HASH) url.hash = '';
  return `${url.pathname}${url.search}${url.hash}`;
}
