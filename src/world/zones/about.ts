import { BoxGeometry, Color, IcosahedronGeometry } from 'three';
import { localize } from '../../content/format';
import { profile } from '../../content/profile';
import type { Lang } from '../../i18n';
import { chips, h, section, stats } from '../../ui/dom';
import type { PanelContent } from '../../ui/panel';
import { getMaterial, getNeonMaterial, instanceTintMaterial, PALETTE } from '../materials';
import {
  drawScreen,
  drawText,
  type V3,
  type ZoneBuild,
  type ZoneContext,
  ZoneFrame,
} from './frame';

const COUNTER_Z = -2;
const SHELF_Z = -4.45;
const PRIZE_COLORS = [
  PALETTE.magenta,
  PALETTE.cyan,
  PALETTE.yellow,
  PALETTE.purple,
  PALETTE.red,
  PALETTE.green,
];

/** 8×8 pixel portrait (original art): cap, hair, face. One character per pixel. */
const PORTRAIT = [
  '..MMMM..',
  '.MMMMMM.',
  'YYYYYYMM',
  '.HSSSSH.',
  '.SESSES.',
  '.SSSSSS.',
  '..SDDS..',
  '.CCCCCC.',
];
const PORTRAIT_COLORS: Record<string, number> = {
  M: PALETTE.magenta,
  Y: PALETTE.yellow,
  H: PALETTE.hair,
  S: PALETTE.skin,
  E: PALETTE.trim,
  D: PALETTE.trim,
  C: PALETTE.cyan,
};

function languagesLine(lang: Lang): string {
  return profile.languages
    .map((l) => `${localize(l.name, lang)} (${localize(l.level, lang)})`)
    .join(', ');
}

function aboutPanel(): PanelContent {
  return ({ lang, t }) => ({
    kicker: t('loader.player'),
    title: profile.name,
    body: [
      stats([
        [t('panel.class'), localize(profile.title, lang)],
        [t('panel.specialty'), localize(profile.specialty, lang)],
        [t('panel.level'), localize(profile.experienceLevel, lang)],
        [t('panel.base'), localize(profile.location, lang)],
        [t('panel.languages'), languagesLine(lang)],
      ]),
      ...profile.summary.map((p) => h('p', {}, localize(p, lang))),
      section(
        t('panel.education'),
        ...profile.education.map((e) =>
          h('p', {}, `${localize(e.degree, lang)} — ${e.school} (${e.period})`),
        ),
      ),
      section(t('panel.focus'), chips(profile.focus.map((f) => localize(f, lang)))),
      section(t('panel.controls'), h('p', {}, t('controls.hint'))),
    ],
  });
}

/** About Me: prize counter with shelves of prizes and the "PLAYER 1" character card screen. */
export function buildAboutZone(ctx: ZoneContext): ZoneBuild {
  const frame = new ZoneFrame(ctx);
  const t = (key: string): string => ctx.i18n.t(key);
  const lang = (): Lang => ctx.i18n.getLang();

  // Counter with a yellow neon edge.
  frame
    .prop(0, COUNTER_Z)
    .box(getMaterial('purple'), [5, 1.02, 0.9], [0, 0.51, 0])
    .box(getMaterial('trim'), [5.2, 0.08, 1.05], [0, 1.06, 0])
    .box(getNeonMaterial(PALETTE.yellow), [5, 0.05, 0.03], [0, 0.85, 0.46])
    .box(getNeonMaterial(PALETTE.yellow), [5, 0.05, 0.03], [0, 0.15, 0.46])
    .block(5.2, 1.05);

  // Prize shelves behind the counter.
  const shelves = frame.prop(0, SHELF_Z);
  shelves.box(getMaterial('signBoard'), [6, 2.5, 0.2], [0, 1.25, -0.2]).block(6, 0.6);
  const shelfHeights = [0.55, 1.15, 1.75];
  for (const y of shelfHeights) shelves.box(getMaterial('metal'), [6, 0.06, 0.5], [0, y, 0.05]);

  const plush: { position: V3; color: number; rotY: number }[] = [];
  const boxes: { position: V3; color: number; rotY: number }[] = [];
  shelfHeights.forEach((y, row) => {
    for (let i = 0; i < 9; i++) {
      const x = -2.7 + i * 0.67;
      const color = PRIZE_COLORS[(i + row * 2) % PRIZE_COLORS.length]!;
      const target = (i + row) % 2 === 0 ? plush : boxes;
      target.push({ position: shelves.point(x, y + 0.17, 0.05), color, rotY: i * 0.7 });
    }
  });
  frame.instanced(new IcosahedronGeometry(0.17, 0), instanceTintMaterial, plush);
  frame.instanced(new BoxGeometry(0.28, 0.28, 0.28), instanceTintMaterial, boxes);

  // "PLAYER 1" character card standing on the counter.
  const card = frame.prop(0, COUNTER_Z - 0.1);
  card.box(getMaterial('trim'), [1.9, 1.35, 0.12], [0, 1.78, 0]);
  card.box(getNeonMaterial(PALETTE.cyan), [1.96, 0.04, 0.04], [0, 2.47, 0.04]);
  card.label(1.76, 1.22, [0, 1.78, 0.062], (c, w, hgt) => {
    drawScreen(c, w, hgt, PALETTE.yellow);
    drawText(c, t('loader.player'), w / 2, hgt * 0.12, {
      maxWidth: w - 40,
      size: 30,
      color: PALETTE.cyan,
    });

    // Pixel portrait on the left.
    const cell = Math.floor(hgt * 0.07);
    const ox = Math.round(w * 0.06);
    const oy = Math.round(hgt * 0.26);
    PORTRAIT.forEach((row, r) => {
      [...row].forEach((ch, col) => {
        const color = PORTRAIT_COLORS[ch];
        if (color === undefined) return;
        c.fillStyle = new Color(color).getStyle();
        c.fillRect(ox + col * cell, oy + r * cell, cell, cell);
      });
    });

    const textX = w * 0.66;
    const textW = w * 0.6;
    drawText(c, profile.name.toUpperCase(), textX, hgt * 0.3, {
      maxWidth: textW,
      size: 30,
      color: PALETTE.yellow,
    });
    const lines: [string, string][] = [
      [t('arcade.class'), localize(profile.title, lang())],
      [t('arcade.spec'), localize(profile.specialty, lang())],
      [t('arcade.lvl'), localize(profile.experienceLevel, lang())],
      [t('arcade.base'), localize(profile.location, lang())],
    ];
    lines.forEach(([key, value], i) => {
      drawText(c, `${key}: ${value}`.toUpperCase(), textX, hgt * (0.45 + i * 0.12), {
        maxWidth: textW,
        size: 18,
        color: '#ffffff',
        glow: false,
      });
    });
    drawText(c, t('loader.ready').toUpperCase(), w / 2, hgt * 0.92, {
      maxWidth: w - 40,
      size: 16,
      color: PALETTE.magenta,
    });
  });

  return frame.finish([
    {
      id: 'about-card',
      position: frame.world(0, COUNTER_Z + 1.25),
      radius: 1.6,
      labelKey: 'zones.about',
      open: aboutPanel,
    },
  ]);
}
