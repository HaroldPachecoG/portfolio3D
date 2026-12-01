/** Tiny DOM helpers for panel content: text is always set via text nodes, never innerHTML. */

export type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === 'className') element.className = value;
    else element.setAttribute(name, value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(child);
  }
  return element;
}

/** Link that opens in a new tab without giving the target page access to this one. */
export function externalLink(href: string, text: string): HTMLAnchorElement {
  return h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

/** Compact list of tags (technologies, favorites). */
export function chips(items: readonly string[]): HTMLUListElement {
  return h('ul', { className: 'chips' }, ...items.map((item) => h('li', {}, item)));
}

export function bulletList(items: readonly string[]): HTMLUListElement {
  return h('ul', { className: 'panel__list' }, ...items.map((item) => h('li', {}, item)));
}

/** Term/description pairs rendered as a definition list. */
export function stats(rows: readonly [string, string][]): HTMLDListElement {
  return h(
    'dl',
    { className: 'stats' },
    ...rows.flatMap(([term, value]) => [h('dt', {}, term), h('dd', {}, value)]),
  );
}

export function section(heading: string, ...children: Child[]): HTMLElement {
  return h('section', { className: 'panel__section' }, h('h3', {}, heading), ...children);
}
