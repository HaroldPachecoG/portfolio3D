import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createI18n } from '../src/i18n/index';
import { PLAYER_RADIUS } from '../src/player/controller';
import { type AABB, ColliderSet, hallColliders } from '../src/world/colliders';
import { HALL, WALL_THICKNESS, ZONES, zoneBounds, zoneEntry } from '../src/world/layout';
import { buildZones, type Zones } from '../src/world/zones';

function distanceToBox(p: { x: number; z: number }, b: AABB): number {
  const cx = Math.min(Math.max(p.x, b.minX), b.maxX);
  const cz = Math.min(Math.max(p.z, b.minZ), b.maxZ);
  return Math.hypot(p.x - cx, p.z - cz);
}

describe('zoneEntry (go-to-zone teleport target)', () => {
  let zones: Zones;
  const colliders = new ColliderSet(hallColliders());

  beforeAll(() => {
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => null }),
    });
    const i18n = createI18n({ storage: null, navigatorLanguage: 'en', root: null });
    zones = buildZones({ colliders, i18n });
  });

  afterAll(() => {
    zones.dispose();
    vi.unstubAllGlobals();
  });

  it('stands in the central aisle just outside each zone footprint', () => {
    for (const zone of ZONES) {
      const { position } = zoneEntry(zone);
      const bounds = zoneBounds(zone);
      const outside =
        position.x < bounds.minX ||
        position.x > bounds.maxX ||
        position.z < bounds.minZ ||
        position.z > bounds.maxZ;
      expect(outside, zone.id).toBe(true);
      expect(distanceToBox(position, bounds), zone.id).toBeLessThan(2);
      expect(Math.abs(position.x)).toBeLessThan(HALL.width / 2 - WALL_THICKNESS);
      expect(Math.abs(position.z)).toBeLessThan(HALL.depth / 2 - WALL_THICKNESS);
    }
  });

  it('faces the zone it teleports to', () => {
    for (const zone of ZONES) {
      const { position, heading } = zoneEntry(zone);
      const dx = zone.center.x - position.x;
      const dz = zone.center.z - position.z;
      const length = Math.hypot(dx, dz);
      expect(Math.sin(heading), zone.id).toBeCloseTo(dx / length);
      expect(Math.cos(heading), zone.id).toBeCloseTo(dz / length);
    }
  });

  it('never drops the player inside a collider', () => {
    for (const zone of ZONES) {
      const { position } = zoneEntry(zone);
      for (const box of colliders.boxes) {
        expect(distanceToBox(position, box), `${zone.id} ${JSON.stringify(box)}`).toBeGreaterThan(
          PLAYER_RADIUS,
        );
      }
    }
  });
});
