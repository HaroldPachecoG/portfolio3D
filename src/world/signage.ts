import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { I18n } from '../i18n';
import { HALL, WALL_HEIGHT, WALL_THICKNESS, type ZoneDef } from './layout';
import { getMaterial, PALETTE, vertexColorNeon } from './materials';

export const SIGN_FONT_FAMILY = '"Press Start 2P", "Courier New", monospace';
const SIGN_CANVAS = { width: 512, height: 128 } as const;
const SIGN_SIZE = { w: 7, h: 1.75 } as const;
const SIGN_Y = WALL_HEIGHT - 1.9;

/**
 * Largest font size (stepping down by 2px) whose text width fits in maxWidth.
 * `measure(size)` returns the rendered width of the text at that font size.
 */
export function fitFontSize(
  measure: (size: number) => number,
  maxWidth: number,
  start = 64,
  min = 16,
): number {
  let size = start;
  while (size > min && measure(size) > maxWidth) size -= 2;
  return Math.max(size, min);
}

function colored(geometry: BufferGeometry, hex: number): BufferGeometry {
  const color = new Color(hex);
  const count = geometry.getAttribute('position').count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set([color.r, color.g, color.b], i * 3);
  geometry.setAttribute('color', new Float32BufferAttribute(data, 3));
  return geometry;
}

function box(w: number, h: number, d: number, x: number, y: number, z: number): BoxGeometry {
  const geometry = new BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  return geometry;
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Failed to merge signage geometry');
  return merged;
}

/** Neon outline on the floor around a zone footprint, in the zone color. */
function floorFrame(zone: ZoneDef): BufferGeometry[] {
  const { x, z } = zone.center;
  const { w, d } = zone.size;
  const s = 0.15;
  const h = 0.02;
  const y = 0.02;
  return [
    box(w, h, s, x, y, z - d / 2),
    box(w, h, s, x, y, z + d / 2),
    box(s, h, d, x - w / 2, y, z),
    box(s, h, d, x + w / 2, y, z),
  ].map((g) => colored(g, zone.color));
}

function floorTint(zone: ZoneDef): BufferGeometry {
  const plane = new PlaneGeometry(zone.size.w, zone.size.d);
  plane.rotateX(-Math.PI / 2);
  plane.translate(zone.center.x, 0.015, zone.center.z);
  return colored(plane, zone.color);
}

function drawSign(canvas: HTMLCanvasElement, label: string, color: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const css = new Color(color).getStyle();

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = new Color(PALETTE.signBoard).getStyle();
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = css;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, width - 12, height - 12);

  const text = label.toUpperCase();
  const size = fitFontSize((px) => {
    ctx.font = `bold ${px}px ${SIGN_FONT_FAMILY}`;
    return ctx.measureText(text).width;
  }, width - 56);
  ctx.font = `bold ${size}px ${SIGN_FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = css;
  ctx.shadowBlur = 18;
  ctx.fillStyle = css;
  ctx.fillText(text, width / 2, height / 2 + 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.35;
  ctx.fillText(text, width / 2, height / 2 + 2);
  ctx.globalAlpha = 1;
}

export interface Signage {
  group: Group;
  dispose(): void;
}

/**
 * Floor markings and hanging signs for every zone. Sign labels come from i18n and
 * are redrawn whenever the language changes.
 */
export function buildSignage(zones: readonly ZoneDef[], i18n: I18n): Signage {
  const group = new Group();
  group.name = 'signage';

  const frames = new Mesh(merge(zones.flatMap(floorFrame)), vertexColorNeon);
  frames.name = 'zone-frames';
  group.add(frames);

  const tintMaterial = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tints = new Mesh(merge(zones.map(floorTint)), tintMaterial);
  tints.name = 'zone-tints';
  group.add(tints);

  // Sign boards share one mesh; rods and one truss beam per row share another.
  const boards = zones.map((z) =>
    box(SIGN_SIZE.w, SIGN_SIZE.h, 0.3, z.center.x, SIGN_Y, z.center.z),
  );
  group.add(new Mesh(merge(boards), getMaterial('signBoard')));

  const rodHeight = WALL_HEIGHT - (SIGN_Y + SIGN_SIZE.h / 2);
  const rods = zones.flatMap((z) =>
    [-1, 1].map((side) =>
      box(
        0.08,
        rodHeight,
        0.08,
        z.center.x + side * (SIGN_SIZE.w / 2 - 0.6),
        WALL_HEIGHT - rodHeight / 2,
        z.center.z,
      ),
    ),
  );
  const rows = [...new Set(zones.map((z) => z.center.z))];
  const beams = rows.map((rz) =>
    box(HALL.width - WALL_THICKNESS * 2, 0.25, 0.25, 0, WALL_HEIGHT, rz),
  );
  group.add(new Mesh(merge([...rods, ...beams]), getMaterial('metal')));

  const faceGeometry = new PlaneGeometry(SIGN_SIZE.w - 0.3, SIGN_SIZE.h - 0.25);
  const faces = zones.map((zone) => {
    const canvas = document.createElement('canvas');
    canvas.width = SIGN_CANVAS.width;
    canvas.height = SIGN_CANVAS.height;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new MeshBasicMaterial({ map: texture });
    const mesh = new Mesh(faceGeometry, material);
    mesh.position.set(zone.center.x, SIGN_Y, zone.center.z + 0.16);
    mesh.name = `sign-${zone.id}`;
    group.add(mesh);
    return { zone, canvas, texture, material };
  });

  const redraw = (): void => {
    for (const face of faces) {
      drawSign(face.canvas, i18n.t(`zones.${face.zone.id}`), face.zone.color);
      face.texture.needsUpdate = true;
    }
  };
  redraw();
  const unsubscribe = i18n.onChange(redraw);

  // Fonts may finish loading after the first draw; redraw once they are ready.
  if (typeof document !== 'undefined' && 'fonts' in document) {
    void document.fonts.ready.then(redraw);
  }

  return {
    group,
    dispose() {
      unsubscribe();
      for (const face of faces) {
        face.texture.dispose();
        face.material.dispose();
      }
      faceGeometry.dispose();
      tintMaterial.dispose();
      group.traverse((obj) => {
        if (obj instanceof Mesh && obj.geometry !== faceGeometry) obj.geometry.dispose();
      });
    },
  };
}
