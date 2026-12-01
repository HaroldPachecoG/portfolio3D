import { describe, expect, it } from 'vitest';
import {
  type AABB,
  aabbFromCenter,
  ColliderSet,
  hallColliders,
  moveCircle,
  pushOutOfBox,
  resolveCircle,
} from '../src/world/colliders';
import { HALL, SPAWN, WALL_THICKNESS } from '../src/world/layout';

const R = 0.35;

/** Distance from a point to the closest point of a box (0 when inside). */
function distanceToBox(p: { x: number; z: number }, b: AABB): number {
  const cx = Math.min(Math.max(p.x, b.minX), b.maxX);
  const cz = Math.min(Math.max(p.z, b.minZ), b.maxZ);
  return Math.hypot(p.x - cx, p.z - cz);
}

describe('aabbFromCenter', () => {
  it('builds bounds from center and size', () => {
    expect(aabbFromCenter(1, 2, 4, 6)).toEqual({ minX: -1, maxX: 3, minZ: -1, maxZ: 5 });
  });
});

describe('pushOutOfBox', () => {
  const box = aabbFromCenter(0, 0, 2, 2);

  it('returns null when the circle does not touch the box', () => {
    expect(pushOutOfBox({ x: 3, z: 0 }, R, box)).toBeNull();
  });

  it('pushes an overlapping circle out along the face normal', () => {
    const out = pushOutOfBox({ x: 1.2, z: 0.3 }, R, box)!;
    expect(out.x).toBeCloseTo(1 + R);
    expect(out.z).toBeCloseTo(0.3);
  });

  it('pushes a circle whose center is inside along the shallowest axis', () => {
    const out = pushOutOfBox({ x: 0.1, z: 0.9 }, R, box)!;
    expect(out.x).toBeCloseTo(0.1);
    expect(out.z).toBeCloseTo(1 + R);
  });

  it('pushes away from a convex corner diagonally', () => {
    const out = pushOutOfBox({ x: 1.1, z: 1.1 }, R, box)!;
    expect(distanceToBox(out, box)).toBeCloseTo(R);
    expect(out.x).toBeCloseTo(out.z);
  });
});

describe('moveCircle', () => {
  const wall = aabbFromCenter(0, -5, 20, 1); // spans z in [-5.5, -4.5]

  it('moves freely without obstacles', () => {
    const end = moveCircle({ x: 0, z: 0 }, 1, 2, R, []);
    expect(end.x).toBeCloseTo(1);
    expect(end.z).toBeCloseTo(2);
  });

  it('stops at a wall it walks into', () => {
    const end = moveCircle({ x: 0, z: -3 }, 0, -3, R, [wall]);
    expect(end.z).toBeCloseTo(-4.5 + R);
    expect(end.x).toBeCloseTo(0);
  });

  it('slides along a wall when moving diagonally into it', () => {
    const end = moveCircle({ x: 0, z: -4.5 + R }, 2, -2, R, [wall]);
    expect(end.z).toBeCloseTo(-4.5 + R);
    expect(end.x).toBeCloseTo(2, 1);
  });

  it('settles into an inner corner formed by two walls', () => {
    const side = aabbFromCenter(5.5, 0, 1, 20); // spans x in [5, 6]
    const end = moveCircle({ x: 3, z: -2 }, 4, -4, R, [wall, side]);
    expect(end.x).toBeCloseTo(5 - R);
    expect(end.z).toBeCloseTo(-4.5 + R);
  });

  it('does not tunnel through a thin wall on a large step', () => {
    const thin = aabbFromCenter(0, -1, 20, 0.1);
    const end = moveCircle({ x: 0, z: 0 }, 0, -10, R, [thin]);
    expect(end.z).toBeGreaterThan(-0.95);
    expect(end.z).toBeCloseTo(-0.95 + R);
  });
});

describe('resolveCircle', () => {
  it('separates a circle from several overlapping boxes', () => {
    const boxes = [aabbFromCenter(0, 0, 2, 2), aabbFromCenter(2.2, 0, 2, 2)];
    const out = resolveCircle({ x: 1.1, z: 1.2 }, R, boxes);
    for (const b of boxes) expect(distanceToBox(out, b)).toBeGreaterThanOrEqual(R - 1e-6);
  });
});

describe('hallColliders', () => {
  const set = new ColliderSet(hallColliders());
  const halfW = HALL.width / 2 - WALL_THICKNESS;
  const halfD = HALL.depth / 2 - WALL_THICKNESS;

  it('leaves the spawn point free', () => {
    for (const b of set.boxes) expect(distanceToBox(SPAWN, b)).toBeGreaterThan(R);
  });

  it('keeps the player inside the hall, including through the doorway', () => {
    const outDoor = set.move({ x: SPAWN.x, z: SPAWN.z }, 0, 20, R);
    expect(outDoor.z).toBeLessThanOrEqual(halfD);
    const outLeft = set.move({ x: 0, z: 0 }, -40, 0, R);
    expect(outLeft.x).toBeGreaterThanOrEqual(-halfW);
    const outBack = set.move({ x: 0, z: 0 }, 0, -40, R);
    expect(outBack.z).toBeGreaterThanOrEqual(-halfD);
  });

  it('registers extra prop footprints', () => {
    const local = new ColliderSet();
    local.addRect(0, -2, 2, 2);
    const end = local.move({ x: 0, z: 1 }, 0, -3, R);
    expect(end.z).toBeCloseTo(-1 + R);
  });
});
