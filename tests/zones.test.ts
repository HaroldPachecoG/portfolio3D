import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createI18n } from '../src/i18n/index';
import { PLAYER_RADIUS } from '../src/player/controller';
import { type AABB, ColliderSet, hallColliders } from '../src/world/colliders';
import { ENTRANCE_WIDTH, SPAWN, ZONES, zoneBounds } from '../src/world/layout';
import { buildZones, type Zones } from '../src/world/zones';

/** Distance from a point to the closest point of a box (0 when inside). */
function distanceToBox(p: { x: number; z: number }, b: AABB): number {
  const cx = Math.min(Math.max(p.x, b.minX), b.maxX);
  const cz = Math.min(Math.max(p.z, b.minZ), b.maxZ);
  return Math.hypot(p.x - cx, p.z - cz);
}

describe('zones', () => {
  let zones: Zones;
  let propColliders: AABB[];
  const colliders = new ColliderSet(hallColliders());
  const wallCount = colliders.boxes.length;

  beforeAll(() => {
    // Labels draw on canvases; a context-less canvas is enough to build the scene graph in Node.
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => null }),
    });
    const i18n = createI18n({ storage: null, navigatorLanguage: 'en', root: null });
    zones = buildZones({ colliders, i18n });
    propColliders = colliders.boxes.slice(wallCount);
  });

  afterAll(() => {
    zones.dispose();
    vi.unstubAllGlobals();
  });

  it('offers interactables in every zone, with unique ids', () => {
    const ids = zones.interactables.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const zone of ZONES) {
      expect(
        ids.some((id) => id.startsWith(zone.id)),
        zone.id,
      ).toBe(true);
    }
    expect(ids.filter((id) => id.startsWith('experience'))).toHaveLength(5);
    expect(ids.filter((id) => id.startsWith('skills'))).toHaveLength(5);
  });

  it('keeps every prop collider inside its zone footprint', () => {
    for (const box of propColliders) {
      const inside = ZONES.some((zone) => {
        const b = zoneBounds(zone);
        return (
          box.minX >= b.minX - 1e-6 &&
          box.maxX <= b.maxX + 1e-6 &&
          box.minZ >= b.minZ - 1e-6 &&
          box.maxZ <= b.maxZ + 1e-6
        );
      });
      expect(inside, JSON.stringify(box)).toBe(true);
    }
  });

  it('leaves the spawn point and the entrance aisle clear', () => {
    for (const box of propColliders) {
      expect(distanceToBox(SPAWN, box)).toBeGreaterThan(PLAYER_RADIUS);
      expect(box.maxX < -ENTRANCE_WIDTH / 2 || box.minX > ENTRANCE_WIDTH / 2).toBe(true);
    }
  });

  it('places every interaction point where the player can stand', () => {
    for (const item of zones.interactables) {
      for (const box of colliders.boxes) {
        expect(distanceToBox(item.position, box), item.id).toBeGreaterThanOrEqual(PLAYER_RADIUS);
      }
    }
  });

  it('gives every interactable a panel and a non-empty prompt detail when it has one', () => {
    // Panel bodies need real DOM nodes, so only the builders and prompt details are checked here.
    const t = (key: string) => key;
    for (const lang of ['es', 'en'] as const) {
      for (const item of zones.interactables) {
        expect(typeof item.open(), item.id).toBe('function');
        if (item.detail) expect(item.detail({ lang, t }).trim(), item.id).not.toBe('');
      }
    }
  });
});
