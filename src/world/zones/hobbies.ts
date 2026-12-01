import { BoxGeometry, SphereGeometry } from 'three';
import { localize } from '../../content/format';
import { type Hobby, type HobbyId, profile } from '../../content/profile';
import type { Interactable } from '../../interaction/proximity';
import { chips, h, section } from '../../ui/dom';
import type { PanelContent } from '../../ui/panel';
import { getMaterial, getNeonMaterial, instanceTintMaterial, PALETTE } from '../materials';
import {
  drawScreen,
  drawText,
  type Prop,
  type V3,
  type ZoneBuild,
  type ZoneContext,
  ZoneFrame,
} from './frame';

/*
 * Chill Corner layout (local frame, +Z faces the aisle, -X is the back-wall side):
 * workbench + open cabinet | couch facing a TV | jukebox, and a reading nook nearer the aisle.
 * All props are original low-poly shapes; favorites appear only as plain text.
 */

const BOOK_COLORS = [
  PALETTE.red,
  PALETTE.cyan,
  PALETTE.yellow,
  PALETTE.green,
  PALETTE.magenta,
  PALETTE.purple,
];

function hobby(id: HobbyId): Hobby {
  const found = profile.hobbies.find((item) => item.id === id);
  if (!found) throw new Error(`Missing hobby ${id}`);
  return found;
}

function hobbyPanel(item: Hobby): PanelContent {
  return ({ lang, t }) => ({
    kicker: t('zones.hobbies'),
    title: localize(item.title, lang),
    body: [
      h('p', {}, localize(item.text, lang)),
      item.favorites?.length ? section(t('panel.favorites'), chips(item.favorites)) : null,
    ].filter((node): node is HTMLElement => node !== null),
  });
}

function interactable(
  prop: Prop,
  item: Hobby,
  px: number,
  pz: number,
  radius: number,
): Interactable {
  return {
    id: `hobbies-${item.id}`,
    position: prop.world(px, pz),
    radius,
    labelKey: 'zones.hobbies',
    detail: ({ lang }) => localize(item.title, lang),
    open: () => hobbyPanel(item),
  };
}

export function buildHobbiesZone(ctx: ZoneContext): ZoneBuild {
  const frame = new ZoneFrame(ctx);
  const t = (key: string): string => ctx.i18n.t(key);
  const wood = getMaterial('wood');
  const trim = getMaterial('trim');
  const interactables: Interactable[] = [];

  // Jukebox: body, rounded top, neon arcs, artist list and a helmet-shaped silhouette on top.
  const music = hobby('music');
  const jukebox = frame.prop(3.2, -4.6);
  jukebox
    .box(wood, [1.1, 1.3, 0.7], [0, 0.65, 0])
    .add(
      getMaterial('purple'),
      new SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1, 0.64),
      [0, 1.3, 0],
    )
    .box(getNeonMaterial(PALETTE.magenta), [1.12, 0.05, 0.05], [0, 1.32, 0.33])
    .box(getNeonMaterial(PALETTE.cyan), [0.05, 1.25, 0.05], [-0.53, 0.65, 0.35])
    .box(getNeonMaterial(PALETTE.cyan), [0.05, 1.25, 0.05], [0.53, 0.65, 0.35])
    .sphere(trim, 0.17, [0, 1.98, 0])
    .box(getNeonMaterial(PALETTE.yellow), [0.26, 0.05, 0.02], [0, 1.99, 0.16])
    .block(1.1, 0.7);
  jukebox.label(0.86, 0.6, [0, 0.85, 0.352], (c, w, hgt) => {
    drawScreen(c, w, hgt, PALETTE.magenta);
    drawText(c, t('arcade.jukebox'), w / 2, hgt * 0.14, {
      maxWidth: w - 20,
      size: 24,
      color: PALETTE.yellow,
    });
    (music.favorites ?? []).slice(0, 5).forEach((artist, i) => {
      drawText(c, `${i + 1}. ${artist}`, w / 2, hgt * (0.32 + i * 0.14), {
        maxWidth: w - 24,
        size: 14,
        color: '#ffffff',
        glow: false,
      });
    });
  });
  interactables.push(interactable(jukebox, music, 0, 1.2, 0.9));

  // Games: TV on a low stand with a console, a couch facing it, a capsule ball and a toy car.
  const games = hobby('games');
  const tv = frame.prop(0.4, -5.2);
  tv.box(wood, [1.6, 0.5, 0.5], [0, 0.25, 0])
    .box(trim, [1.5, 0.9, 0.12], [0, 0.97, -0.05])
    .box(getMaterial('white'), [0.4, 0.08, 0.3], [-0.45, 0.54, 0.05])
    .box(getNeonMaterial(PALETTE.green), [0.04, 0.02, 0.02], [-0.3, 0.55, 0.21])
    .add(
      getMaterial('red'),
      new SphereGeometry(0.09, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2),
      [0.55, 0.59, 0.05],
    )
    .add(
      getMaterial('white'),
      new SphereGeometry(0.09, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      [0.55, 0.59, 0.05],
    )
    .box(getMaterial('yellow'), [0.32, 0.1, 0.16], [0.3, 0.05, 0.55])
    .box(getMaterial('cyan'), [0.16, 0.08, 0.14], [0.27, 0.14, 0.55])
    .block(1.6, 0.5);
  tv.label(1.36, 0.76, [0, 0.97, 0.012], (c, w, hgt) => {
    drawScreen(c, w, hgt, PALETTE.green);
    drawText(c, '1 PLAYER', w / 2, hgt * 0.38, {
      maxWidth: w - 30,
      size: 30,
      color: PALETTE.yellow,
    });
    drawText(c, t('arcade.pressStart'), w / 2, hgt * 0.68, {
      maxWidth: w - 30,
      size: 20,
      color: '#ffffff',
    });
  });

  // Couch faces the TV (-Z): seat, cushions, backrest toward the aisle, armrests.
  const couch = frame.prop(0.4, -2.9, Math.PI);
  couch
    .box(getMaterial('purple'), [2, 0.42, 0.85], [0, 0.21, 0])
    .box(getMaterial('magenta'), [1.6, 0.14, 0.7], [0, 0.49, 0.05])
    .box(getMaterial('purple'), [2, 0.62, 0.22], [0, 0.73, -0.32])
    .box(getMaterial('purple'), [0.22, 0.6, 0.85], [-0.9, 0.4, 0])
    .box(getMaterial('purple'), [0.22, 0.6, 0.85], [0.9, 0.4, 0])
    // Toy guitar controller resting on the seat.
    .box(getMaterial('red'), [0.36, 0.06, 0.24], [0.4, 0.59, 0.1], 0.5)
    .box(trim, [0.5, 0.04, 0.06], [0.72, 0.59, -0.08], 0.5)
    .block(2, 0.85);
  interactables.push(interactable(couch, games, 0, -1.05, 1));

  // Maker: workbench with tools next to an opened cabinet showing its circuit board.
  const maker = hobby('maker');
  const bench = frame.prop(-2.2, -4.9);
  bench
    .box(wood, [1.6, 0.08, 0.8], [0, 0.92, 0])
    .box(trim, [1.5, 0.88, 0.7], [0, 0.44, -0.02])
    .box(getMaterial('green'), [0.5, 0.02, 0.35], [-0.3, 0.97, 0.05])
    .box(getMaterial('yellow'), [0.18, 0.28, 0.08], [0.25, 1.1, -0.15])
    .cylinder(getMaterial('metal'), 0.02, 0.5, [0.6, 1.2, -0.25], 6)
    .box(getNeonMaterial(PALETTE.yellow), [0.18, 0.06, 0.12], [0.6, 1.46, -0.2])
    .block(1.6, 0.8);
  const opened = frame.prop(-3.45, -5.0);
  opened
    .box(getMaterial('purple'), [0.08, 2, 0.8], [-0.38, 1, 0])
    .box(getMaterial('purple'), [0.08, 2, 0.8], [0.38, 1, 0])
    .box(getMaterial('purple'), [0.84, 0.08, 0.8], [0, 2, 0])
    .box(getMaterial('purple'), [0.84, 0.08, 0.8], [0, 0.04, 0])
    .box(trim, [0.68, 1.9, 0.04], [0, 1, -0.38])
    .box(getMaterial('green'), [0.5, 0.6, 0.03], [0, 1.3, -0.35])
    .box(getNeonMaterial(PALETTE.cyan), [0.04, 0.5, 0.02], [-0.15, 0.85, -0.33])
    .box(getNeonMaterial(PALETTE.magenta), [0.04, 0.4, 0.02], [0.12, 0.8, -0.33])
    .block(0.84, 0.8);
  interactables.push(interactable(bench, maker, 0, 1.25, 1));

  // Reading nook: bookshelf against the back-wall side, armchair with a red balloon.
  const reading = hobby('reading');
  const shelf = frame.prop(-3.6, 1.5, Math.PI / 2);
  shelf
    .box(wood, [0.06, 2, 0.45], [-0.77, 1, 0])
    .box(wood, [0.06, 2, 0.45], [0.77, 1, 0])
    .box(wood, [1.6, 0.06, 0.45], [0, 1.97, 0])
    .box(trim, [1.6, 2, 0.04], [0, 1, -0.205])
    .block(1.6, 0.45);
  const books: { position: V3; color: number; scale: number }[] = [];
  [0.08, 0.72, 1.36].forEach((y, row) => {
    shelf.box(wood, [1.48, 0.05, 0.41], [0, y, 0]);
    for (let i = 0; i < 8; i++) {
      const scale = 0.85 + ((i * 7 + row * 3) % 4) * 0.06;
      books.push({
        // Book thickness lies along the shelf's length (frame Z, since the shelf is turned 90°).
        position: shelf.point(-0.6 + i * 0.17, y + 0.025 + 0.21 * scale, 0.02),
        color: BOOK_COLORS[(i + row) % BOOK_COLORS.length]!,
        scale,
      });
    }
  });
  frame.instanced(new BoxGeometry(0.34, 0.42, 0.12), instanceTintMaterial, books);

  const chair = frame.prop(-2.2, 1.5, Math.PI / 2);
  chair
    .box(getMaterial('cyan'), [0.9, 0.45, 0.85], [0, 0.225, 0])
    .box(getMaterial('cyan'), [0.9, 0.8, 0.2], [0, 0.8, -0.33])
    .box(getMaterial('purple'), [0.18, 0.55, 0.85], [-0.45, 0.45, 0])
    .box(getMaterial('purple'), [0.18, 0.55, 0.85], [0.45, 0.45, 0])
    .box(getMaterial('white'), [0.01, 1.4, 0.01], [0.45, 1.42, -0.2])
    .sphere(getMaterial('red'), 0.24, [0.45, 2.3, -0.2])
    .block(1.08, 0.85);
  interactables.push(interactable(chair, reading, 0, 1.05, 1));

  return frame.finish(interactables);
}
