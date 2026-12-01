import { MeshLambertMaterial, SphereGeometry } from 'three';
import { localize } from '../../content/format';
import { profile } from '../../content/profile';
import type { Interactable } from '../../interaction/proximity';
import { chips } from '../../ui/dom';
import {
  getMaterial,
  getNeonMaterial,
  instanceTintMaterial,
  PALETTE,
  type PaletteKey,
} from '../materials';
import {
  drawScreen,
  drawText,
  type V3,
  type ZoneBuild,
  type ZoneContext,
  ZoneFrame,
} from './frame';

const SPACING = 1.6;
const ROW_Z = -3.2;
const MACHINE = { w: 1.3, d: 1.2 } as const;
const BODY_COLORS: PaletteKey[] = ['magenta', 'cyan', 'yellow', 'purple', 'green'];
const CAPSULE_COLORS = [
  PALETTE.magenta,
  PALETTE.cyan,
  PALETTE.yellow,
  PALETTE.purple,
  PALETTE.red,
  PALETTE.green,
];

/** Deterministic capsule spots on the floor of a claw machine's glass box. */
function capsuleSpots(count: number): { x: number; y: number; z: number }[] {
  const perRow = 3;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    return {
      x: (col - 1) * 0.3 + (row % 2) * 0.12,
      y: 1.03 + row * 0.16,
      z: ((row * 0.37) % 0.5) - 0.2 + (col % 2) * 0.1,
    };
  });
}

/** Tech Stack: one claw machine per skill category, filled with one capsule per technology. */
export function buildSkillsZone(ctx: ZoneContext): ZoneBuild {
  const frame = new ZoneFrame(ctx);
  const glass = frame.own(
    new MeshLambertMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  const metal = getMaterial('metal');
  const capsules: { position: V3; color: number }[] = [];
  const start = -((profile.skills.length - 1) * SPACING) / 2;

  const interactables: Interactable[] = profile.skills.map((group, index) => {
    const x = start + index * SPACING;
    const body = getMaterial(BODY_COLORS[index % BODY_COLORS.length]!);
    const prop = frame.prop(x, ROW_Z);
    prop
      .box(body, [MACHINE.w, 0.9, MACHINE.d], [0, 0.45, 0])
      .box(glass, [MACHINE.w - 0.1, 1.0, MACHINE.d - 0.1], [0, 1.4, 0])
      .box(body, [MACHINE.w, 0.35, MACHINE.d], [0, 2.075, 0])
      .box(getMaterial('trim'), [0.32, 0.3, 0.04], [0.35, 0.55, MACHINE.d / 2 + 0.01])
      .cylinder(metal, 0.02, 0.4, [0, 1.7, 0], 6)
      .box(getMaterial('yellow'), [0.22, 0.07, 0.22], [0, 1.48, 0])
      .block(MACHINE.w, MACHINE.d);
    for (const [cx, cz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      prop.box(
        metal,
        [0.06, 1.0, 0.06],
        [cx * (MACHINE.w / 2 - 0.05), 1.4, cz * (MACHINE.d / 2 - 0.05)],
      );
    }
    prop.box(getNeonMaterial(PALETTE.cyan), [MACHINE.w, 0.04, 0.04], [0, 0.92, MACHINE.d / 2]);

    capsuleSpots(group.items.length).forEach((spot, i) => {
      capsules.push({
        position: prop.point(spot.x, spot.y, spot.z),
        color: CAPSULE_COLORS[(i + index) % CAPSULE_COLORS.length]!,
      });
    });

    prop.label(MACHINE.w - 0.06, 0.3, [0, 2.075, MACHINE.d / 2 + 0.002], (c, w, hgt) => {
      drawScreen(c, w, hgt, PALETTE.cyan);
      drawText(c, localize(group.category, ctx.i18n.getLang()).toUpperCase(), w / 2, hgt / 2, {
        maxWidth: w - 20,
        size: 22,
        color: PALETTE.yellow,
      });
    });

    return {
      id: `skills-${index}`,
      position: prop.world(0, 1.35),
      radius: 0.85,
      labelKey: 'zones.skills',
      detail: ({ lang }) => localize(group.category, lang),
      open:
        () =>
        ({ lang, t }) => ({
          kicker: t('zones.skills'),
          title: localize(group.category, lang),
          body: [chips(group.items)],
        }),
    };
  });

  frame.instanced(new SphereGeometry(0.12, 10, 8), instanceTintMaterial, capsules);
  return frame.finish(interactables);
}
