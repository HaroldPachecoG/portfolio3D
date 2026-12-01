import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { I18n } from '../../i18n';
import type { Interactable } from '../../interaction/proximity';
import { type AABB, type ColliderSet } from '../colliders';
import type { Vec2, ZoneDef } from '../layout';
import { PALETTE } from '../materials';
import { fitFontSize, SIGN_FONT_FAMILY } from '../signage';

/*
 * Every zone is built in a local frame: origin at the zone center, local +Z facing the
 * central aisle (where visitors walk), local X running along the zone's long side.
 */

/** Rotation that turns a zone's local +Z towards the central aisle (x = 0). */
export function aisleYaw(zone: ZoneDef): number {
  return zone.center.x < 0 ? Math.PI / 2 : -Math.PI / 2;
}

/** Rotates (x, z) around the Y axis like three.js `rotation.y`. */
function rotate(x: number, z: number, yaw: number): Vec2 {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: x * c + z * s, z: -x * s + z * c };
}

export function localToWorld(zone: ZoneDef, lx: number, lz: number): Vec2 {
  const r = rotate(lx, lz, aisleYaw(zone));
  return { x: zone.center.x + r.x, z: zone.center.z + r.z };
}

/** World AABB of a local w×d footprint centered at (lx, lz), optionally rotated by `rotY`. */
export function footprintToWorld(
  zone: ZoneDef,
  lx: number,
  lz: number,
  w: number,
  d: number,
  rotY = 0,
): AABB {
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const [cx, cz] of [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [w / 2, d / 2],
  ] as const) {
    const corner = rotate(cx, cz, rotY);
    const p = localToWorld(zone, lx + corner.x, lz + corner.z);
    box.minX = Math.min(box.minX, p.x);
    box.maxX = Math.max(box.maxX, p.x);
    box.minZ = Math.min(box.minZ, p.z);
    box.maxZ = Math.max(box.maxZ, p.z);
  }
  return box;
}

export interface ZoneContext {
  zone: ZoneDef;
  colliders: ColliderSet;
  i18n: I18n;
}

export interface ZoneBuild {
  group: Group;
  interactables: Interactable[];
  dispose(): void;
}

export type V3 = [number, number, number];

/** Canvas painter for a label texture; called again on language changes. */
export type LabelPainter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** Draws one line of arcade text centered at (x, y), shrunk to fit `maxWidth`. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: { maxWidth: number; size: number; color: number | string; glow?: boolean },
): void {
  const color =
    typeof options.color === 'number' ? new Color(options.color).getStyle() : options.color;
  const size = fitFontSize(
    (px) => {
      ctx.font = `${px}px ${SIGN_FONT_FAMILY}`;
      return ctx.measureText(text).width;
    },
    options.maxWidth,
    options.size,
    10,
  );
  ctx.font = `${size}px ${SIGN_FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = options.glow === false ? 0 : 12;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

/** Dark screen background with a colored bezel line. */
export function drawScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: number,
): void {
  ctx.fillStyle = new Color(PALETTE.signBoard).getStyle();
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = new Color(accent).getStyle();
  ctx.lineWidth = Math.max(4, Math.round(h / 24));
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
}

/**
 * Builder for one prop: parts are positioned relative to the prop center and rotated with it.
 * Parts sharing a material are merged per zone, so a whole zone costs a handful of draw calls.
 */
export class Prop {
  constructor(
    private readonly frame: ZoneFrame,
    readonly x: number,
    readonly z: number,
    readonly rotY: number,
  ) {}

  /** Frame-local position of a point given relative to this prop. */
  point(px: number, py: number, pz: number): V3 {
    const r = rotate(px, pz, this.rotY);
    return [this.x + r.x, py, this.z + r.z];
  }

  /** World floor position of a point given relative to this prop. */
  world(px: number, pz: number): Vec2 {
    const [x, , z] = this.point(px, 0, pz);
    return this.frame.world(x, z);
  }

  add(material: Material, geometry: BufferGeometry, [px, py, pz]: V3, rotY = 0): this {
    geometry.rotateY(this.rotY + rotY);
    geometry.translate(...this.point(px, py, pz));
    this.frame.addPart(material, geometry);
    return this;
  }

  box(material: Material, [w, h, d]: V3, position: V3, rotY = 0): this {
    return this.add(material, new BoxGeometry(w, h, d), position, rotY);
  }

  cylinder(material: Material, radius: number, height: number, position: V3, segments = 10): this {
    return this.add(material, new CylinderGeometry(radius, radius, height, segments), position);
  }

  sphere(material: Material, radius: number, position: V3): this {
    return this.add(material, new SphereGeometry(radius, 10, 8), position);
  }

  /** Registers a collider for a w×d footprint centered at (px, pz) relative to the prop. */
  block(w: number, d: number, px = 0, pz = 0): this {
    const [x, , z] = this.point(px, 0, pz);
    this.frame.block(x, z, w, d, this.rotY);
    return this;
  }

  /** Flat canvas label facing the prop's front (+Z), redrawn when the language changes. */
  label(
    width: number,
    height: number,
    position: V3,
    paint: LabelPainter,
    pixelsPerUnit = 256,
  ): Mesh {
    const mesh = this.frame.createLabel(width, height, paint, pixelsPerUnit);
    mesh.position.set(...this.point(...position));
    mesh.rotation.y = this.rotY;
    return mesh;
  }
}

export class ZoneFrame {
  readonly group = new Group();
  private readonly parts = new Map<Material, BufferGeometry[]>();
  private readonly owned: { dispose(): void }[] = [];
  private readonly painters: (() => void)[] = [];

  constructor(readonly ctx: ZoneContext) {
    const { zone } = ctx;
    this.group.name = `zone-${zone.id}`;
    this.group.position.set(zone.center.x, 0, zone.center.z);
    this.group.rotation.y = aisleYaw(zone);
  }

  world(lx: number, lz: number): Vec2 {
    return localToWorld(this.ctx.zone, lx, lz);
  }

  prop(x: number, z: number, rotY = 0): Prop {
    return new Prop(this, x, z, rotY);
  }

  addPart(material: Material, geometry: BufferGeometry): void {
    const list = this.parts.get(material) ?? [];
    list.push(geometry);
    this.parts.set(material, list);
  }

  block(lx: number, lz: number, w: number, d: number, rotY = 0): void {
    this.ctx.colliders.add(footprintToWorld(this.ctx.zone, lx, lz, w, d, rotY));
  }

  /** Keeps a zone-specific resource (material, texture) so `dispose` releases it. */
  own<T extends { dispose(): void }>(resource: T): T {
    this.owned.push(resource);
    return resource;
  }

  /** Repeated small props in one draw call; `color` tints each instance. */
  instanced(
    geometry: BufferGeometry,
    material: Material,
    items: readonly { position: V3; rotY?: number; scale?: number; color?: number }[],
  ): InstancedMesh {
    this.own(geometry);
    const mesh = new InstancedMesh(geometry, material, items.length);
    const matrix = new Matrix4();
    const quaternion = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const color = new Color();
    items.forEach((item, i) => {
      quaternion.setFromAxisAngle(up, item.rotY ?? 0);
      const s = item.scale ?? 1;
      matrix.compose(new Vector3(...item.position), quaternion, new Vector3(s, s, s));
      mesh.setMatrixAt(i, matrix);
      if (item.color !== undefined) mesh.setColorAt(i, color.set(item.color));
    });
    mesh.castShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  createLabel(width: number, height: number, paint: LabelPainter, pixelsPerUnit: number): Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * pixelsPerUnit);
    canvas.height = Math.round(height * pixelsPerUnit);
    const texture = this.own(new CanvasTexture(canvas));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const material = this.own(new MeshBasicMaterial({ map: texture }));
    const mesh = new Mesh(this.own(new PlaneGeometry(width, height)), material);
    const redraw = (): void => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      paint(ctx, canvas.width, canvas.height);
      texture.needsUpdate = true;
    };
    redraw();
    this.painters.push(redraw);
    this.group.add(mesh);
    return mesh;
  }

  /** Redraws every label (e.g. after data changes). */
  redrawLabels(): void {
    for (const redraw of this.painters) redraw();
  }

  /** Merges the batched parts into meshes and returns the finished zone. */
  finish(interactables: Interactable[]): ZoneBuild {
    for (const [material, geometries] of this.parts) {
      const merged = mergeGeometries(geometries);
      for (const geometry of geometries) geometry.dispose();
      if (!merged) throw new Error(`Failed to merge props for ${this.ctx.zone.id}`);
      const mesh = new Mesh(this.own(merged), material);
      // Glass and other see-through parts must not darken what is inside them.
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    this.parts.clear();

    const redrawAll = (): void => this.redrawLabels();
    const unsubscribe = this.ctx.i18n.onChange(redrawAll);
    // Labels use the arcade font; redraw once web fonts are ready.
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(redrawAll);
    }

    return {
      group: this.group,
      interactables,
      dispose: () => {
        unsubscribe();
        for (const resource of this.owned) resource.dispose();
        this.owned.length = 0;
      },
    };
  }
}
