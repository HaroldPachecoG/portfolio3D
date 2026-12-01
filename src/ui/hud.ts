import type { I18n } from '../i18n';
import { ENTRANCE_WIDTH, HALL, type Vec2, type ZoneId, ZONES } from '../world/layout';
import { h } from './dom';
import { createLanguageToggle } from './languageToggle';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: SVGElement[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

export interface HudOptions {
  /** Teleports the player in front of a zone (go-to-zone menu and minimap). */
  onTeleport(zone: ZoneId): void;
  onRecruiterMode(): void;
}

export interface Hud {
  /** Moves the minimap player marker; cheap to call every frame. */
  update(position: Readonly<Vec2>, heading: number): void;
  dispose(): void;
}

/**
 * Heads-up display (PROPOSAL §4.4): language switch, "Go to zone" menu, Recruiter Mode button
 * and a clickable minimap. Everything is a real, labelled, keyboard-reachable control.
 * (The sound toggle waits until the hall has audio.)
 */
export function createHud(root: HTMLElement, i18n: I18n, options: HudOptions): Hud {
  const language = createLanguageToggle(i18n);

  // "Go to zone" disclosure menu.
  const menuId = 'hud-zone-menu';
  const menuButton = h('button', {
    type: 'button',
    className: 'hud__button',
    'aria-expanded': 'false',
    'aria-controls': menuId,
  });
  const zoneButtons = ZONES.map((zone) => {
    const button = h('button', { type: 'button', className: 'hud__menu-item' });
    button.style.setProperty('--zone-color', css(zone.color));
    button.addEventListener('click', () => {
      setMenuOpen(false);
      menuButton.focus();
      options.onTeleport(zone.id);
    });
    return { zone, button };
  });
  const menu = h(
    'ul',
    { id: menuId, className: 'hud__menu' },
    ...zoneButtons.map(({ button }) => h('li', {}, button)),
  );
  menu.hidden = true;
  const goTo = h('div', { className: 'hud__goto' }, menuButton, menu);

  function setMenuOpen(open: boolean): void {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
  }

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    setMenuOpen(open);
    if (open) zoneButtons[0]?.button.focus();
  });
  menu.addEventListener('keydown', (event) => {
    const items = zoneButtons.map((z) => z.button);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      menuButton.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    }
  });
  const onDocumentPointer = (event: PointerEvent): void => {
    if (!menu.hidden && !goTo.contains(event.target as Node)) setMenuOpen(false);
  };
  document.addEventListener('pointerdown', onDocumentPointer);

  const recruiterButton = h('button', { type: 'button', className: 'hud__button' });
  recruiterButton.addEventListener('click', options.onRecruiterMode);

  // Minimap: the SVG viewBox is the hall itself, so world X/Z map straight to SVG x/y.
  const halfW = HALL.width / 2;
  const halfD = HALL.depth / 2;
  const zoneShapes = ZONES.map((zone) => {
    const title = svg('title');
    const shape = svg(
      'g',
      { role: 'button', tabindex: '0', class: 'minimap__zone' },
      title,
      svg('rect', {
        x: String(zone.center.x - zone.size.w / 2),
        y: String(zone.center.z - zone.size.d / 2),
        width: String(zone.size.w),
        height: String(zone.size.d),
        rx: '0.6',
        fill: css(zone.color),
        'fill-opacity': '0.35',
        stroke: css(zone.color),
        'stroke-width': '0.5',
      }),
    );
    const activate = (): void => options.onTeleport(zone.id);
    shape.addEventListener('click', activate);
    shape.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
    return { zone, shape, title };
  });
  const marker = svg(
    'g',
    { class: 'minimap__player', 'aria-hidden': 'true' },
    svg('path', { d: 'M0 2.4 L-1.1 0.2 L1.1 0.2 Z' }),
    svg('circle', { r: '0.9' }),
  );
  const minimap = svg(
    'svg',
    {
      class: 'minimap',
      viewBox: `${-halfW - 1} ${-halfD - 1} ${HALL.width + 2} ${HALL.depth + 2}`,
      role: 'group',
    },
    svg('rect', {
      class: 'minimap__hall',
      x: String(-halfW),
      y: String(-halfD),
      width: String(HALL.width),
      height: String(HALL.depth),
    }),
    svg('rect', {
      class: 'minimap__entrance',
      x: String(-ENTRANCE_WIDTH / 2),
      y: String(halfD - 0.4),
      width: String(ENTRANCE_WIDTH),
      height: '0.8',
    }),
    ...zoneShapes.map((z) => z.shape),
    marker,
  );

  const hud = h(
    'nav',
    { className: 'hud' },
    h('div', { className: 'hud__bar' }, language.element, goTo, recruiterButton),
    minimap,
  );
  root.append(hud);

  const render = (): void => {
    const t = (key: string): string => i18n.t(key);
    hud.setAttribute('aria-label', t('hud.menu'));
    menuButton.textContent = t('hud.goTo');
    recruiterButton.textContent = t('hud.recruiterMode');
    for (const { zone, button } of zoneButtons) button.textContent = t(`zones.${zone.id}`);
    minimap.setAttribute('aria-label', t('hud.minimap'));
    for (const { zone, shape, title } of zoneShapes) {
      const label = `${t('hud.travelTo')}: ${t(`zones.${zone.id}`)}`;
      shape.setAttribute('aria-label', label);
      title.textContent = label;
    }
  };
  render();
  const unsubscribe = i18n.onChange(render);

  let last = { x: NaN, z: NaN, heading: NaN };
  return {
    update(position, heading) {
      if (
        Math.abs(position.x - last.x) < 0.05 &&
        Math.abs(position.z - last.z) < 0.05 &&
        Math.abs(heading - last.heading) < 0.02
      ) {
        return;
      }
      last = { x: position.x, z: position.z, heading };
      // Marker art points along +Y (= world +Z); SVG rotations are clockwise in degrees.
      const degrees = (-heading * 180) / Math.PI;
      marker.setAttribute(
        'transform',
        `translate(${position.x.toFixed(2)} ${position.z.toFixed(2)}) rotate(${degrees.toFixed(1)})`,
      );
    },
    dispose() {
      unsubscribe();
      language.dispose();
      document.removeEventListener('pointerdown', onDocumentPointer);
      hud.remove();
    },
  };
}
