import type { Material } from 'three';
import { getMaterial, getNeonMaterial, PALETTE } from '../materials';
import type { LabelPainter, Prop, ZoneFrame } from './frame';

export interface CabinetOptions {
  /** Body material (side panels). */
  body: Material;
  /** Neon accent color for the front edges. */
  accent: number;
  marquee: LabelPainter;
  screen: LabelPainter;
  /** Uniform size multiplier (the contact cabinet is a bit larger). */
  scale?: number;
}

/** Cabinet footprint at scale 1: width along X, depth along Z. */
export const CABINET_SIZE = { w: 1.2, d: 0.9 } as const;

/**
 * Upright arcade cabinet facing local +Z: lower body, control deck with joystick and buttons,
 * screen, back-lit marquee and neon front edges. Registers its collider.
 */
export function addCabinet(
  frame: ZoneFrame,
  x: number,
  z: number,
  rotY: number,
  options: CabinetOptions,
): Prop {
  const s = options.scale ?? 1;
  const prop = frame.prop(x, z, rotY);
  const dark = getMaterial('trim');
  const w = CABINET_SIZE.w * s;
  const d = CABINET_SIZE.d * s;

  prop
    .box(options.body, [w, 1.0 * s, d], [0, 0.5 * s, 0])
    .box(dark, [w * 0.94, 0.12 * s, 0.42 * s], [0, 1.06 * s, d / 2 - 0.12 * s])
    .box(options.body, [w, 1.15 * s, 0.6 * s], [0, 1.575 * s, -0.15 * s])
    .box(dark, [w, 0.38 * s, 0.75 * s], [0, 2.34 * s, -0.075 * s])
    .sphere(getMaterial('red'), 0.06 * s, [-0.28 * s, 1.18 * s, d / 2 - 0.1 * s])
    .cylinder(getMaterial('yellow'), 0.045 * s, 0.05 * s, [0.05 * s, 1.13 * s, d / 2 - 0.1 * s])
    .cylinder(getMaterial('cyan'), 0.045 * s, 0.05 * s, [0.22 * s, 1.13 * s, d / 2 - 0.1 * s])
    .block(w, d);

  // Neon edges up the front corners.
  const neon = getNeonMaterial(options.accent);
  for (const side of [-1, 1]) {
    prop.box(neon, [0.05 * s, 2.5 * s, 0.05 * s], [side * (w / 2), 1.27 * s, d / 2]);
  }
  // Coin door.
  prop.box(
    getNeonMaterial(PALETTE.yellow),
    [0.18 * s, 0.05 * s, 0.02 * s],
    [0, 0.6 * s, d / 2 + 0.01],
  );

  prop.label(0.92 * s, 0.72 * s, [0, 1.6 * s, 0.151 * s + 0.002], options.screen);
  prop.label(1.12 * s, 0.32 * s, [0, 2.34 * s, 0.3 * s + 0.002], options.marquee);
  return prop;
}
