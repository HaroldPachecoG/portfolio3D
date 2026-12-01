import { ENTRANCE_WIDTH, HALL, type Vec2, WALL_HEIGHT, WALL_THICKNESS } from './layout';
import { wallSpecs } from './room';

/** Axis-aligned box on the XZ plane (PROPOSAL §6.1: no physics engine). */
export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function aabbFromCenter(x: number, z: number, w: number, d: number): AABB {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
}

/**
 * Separates a circle of radius `r` at `p` from `box`.
 * Returns the corrected center, or null when they do not overlap.
 */
export function pushOutOfBox(p: Vec2, r: number, box: AABB): Vec2 | null {
  const cx = Math.min(Math.max(p.x, box.minX), box.maxX);
  const cz = Math.min(Math.max(p.z, box.minZ), box.maxZ);
  const dx = p.x - cx;
  const dz = p.z - cz;
  const distSq = dx * dx + dz * dz;

  if (distSq > 0) {
    if (distSq >= r * r) return null;
    const dist = Math.sqrt(distSq);
    return { x: cx + (dx / dist) * r, z: cz + (dz / dist) * r };
  }

  // Center inside the box: leave through the face with the smallest penetration.
  const exits = [
    { depth: p.x - box.minX, x: box.minX - r, z: p.z },
    { depth: box.maxX - p.x, x: box.maxX + r, z: p.z },
    { depth: p.z - box.minZ, x: p.x, z: box.minZ - r },
    { depth: box.maxZ - p.z, x: p.x, z: box.maxZ + r },
  ];
  let best = exits[0]!;
  for (const exit of exits) if (exit.depth < best.depth) best = exit;
  return { x: best.x, z: best.z };
}

/** Pushes a circle out of every overlapping box; a few passes settle corners. */
export function resolveCircle(p: Vec2, r: number, boxes: readonly AABB[], iterations = 4): Vec2 {
  let current = { x: p.x, z: p.z };
  for (let i = 0; i < iterations; i++) {
    let moved = false;
    for (const box of boxes) {
      const out = pushOutOfBox(current, r, box);
      if (out) {
        current = out;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return current;
}

/**
 * Moves a circle by (dx, dz), resolving collisions after each sub-step.
 * Sub-steps are at most half the radius, so a long frame cannot tunnel through thin walls.
 * Pushing out along the contact normal keeps the tangential motion, which slides along walls.
 */
export function moveCircle(
  from: Vec2,
  dx: number,
  dz: number,
  r: number,
  boxes: readonly AABB[],
): Vec2 {
  const length = Math.hypot(dx, dz);
  const maxStep = Math.max(r * 0.5, 1e-3);
  const steps = Math.max(1, Math.ceil(length / maxStep));
  let p = { x: from.x, z: from.z };
  for (let i = 0; i < steps; i++) {
    p = resolveCircle({ x: p.x + dx / steps, z: p.z + dz / steps }, r, boxes);
  }
  return p;
}

/**
 * Hall walls as colliders: full-height wall boxes from the room geometry, plus an invisible
 * barrier filling the doorway so visitors stay inside the hall.
 */
export function hallColliders(): AABB[] {
  const walls = wallSpecs()
    .filter((spec) => spec.h >= WALL_HEIGHT)
    .map((spec) => aabbFromCenter(spec.x, spec.z, spec.w, spec.d));
  const doorway = aabbFromCenter(
    0,
    HALL.depth / 2 - WALL_THICKNESS / 2,
    ENTRANCE_WIDTH,
    WALL_THICKNESS,
  );
  return [...walls, doorway];
}

/** Mutable collider registry shared by the hall and every zone's props. */
export class ColliderSet {
  readonly boxes: AABB[];

  constructor(boxes: readonly AABB[] = []) {
    this.boxes = [...boxes];
  }

  add(box: AABB): void {
    this.boxes.push(box);
  }

  /** Registers a footprint from its center and size (w along X, d along Z). */
  addRect(x: number, z: number, w: number, d: number): void {
    this.add(aabbFromCenter(x, z, w, d));
  }

  move(from: Vec2, dx: number, dz: number, r: number): Vec2 {
    return moveCircle(from, dx, dz, r, this.boxes);
  }
}
