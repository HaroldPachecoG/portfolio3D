import { describe, expect, it } from 'vitest';
import {
  ENTRANCE_WIDTH,
  HALL,
  SPAWN,
  WALL_THICKNESS,
  ZONE_IDS,
  ZONES,
  getZone,
  zoneBounds,
} from '../src/world/layout';

describe('hall layout', () => {
  it('defines the six zones exactly once', () => {
    expect(ZONES.map((z) => z.id).sort()).toEqual([...ZONE_IDS].sort());
  });

  it('keeps every zone inside the walls', () => {
    const halfW = HALL.width / 2 - WALL_THICKNESS;
    const halfD = HALL.depth / 2 - WALL_THICKNESS;
    for (const zone of ZONES) {
      const b = zoneBounds(zone);
      expect(b.minX, zone.id).toBeGreaterThanOrEqual(-halfW);
      expect(b.maxX, zone.id).toBeLessThanOrEqual(halfW);
      expect(b.minZ, zone.id).toBeGreaterThanOrEqual(-halfD);
      expect(b.maxZ, zone.id).toBeLessThanOrEqual(halfD);
    }
  });

  it('has no overlapping zones', () => {
    for (let i = 0; i < ZONES.length; i++) {
      for (let j = i + 1; j < ZONES.length; j++) {
        const a = zoneBounds(ZONES[i]!);
        const b = zoneBounds(ZONES[j]!);
        const overlap = a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;
        expect(overlap, `${ZONES[i]!.id} vs ${ZONES[j]!.id}`).toBe(false);
      }
    }
  });

  it('follows the floor plan: projects/experience/contact left, hobbies/skills/about right', () => {
    for (const id of ['projects', 'experience', 'contact'] as const) {
      expect(getZone(id).center.x).toBeLessThan(0);
    }
    for (const id of ['hobbies', 'skills', 'about'] as const) {
      expect(getZone(id).center.x).toBeGreaterThan(0);
    }
    expect(getZone('projects').center.z).toBeLessThan(getZone('experience').center.z);
    expect(getZone('experience').center.z).toBeLessThan(getZone('contact').center.z);
    expect(getZone('hobbies').center.z).toBeLessThan(getZone('skills').center.z);
    expect(getZone('skills').center.z).toBeLessThan(getZone('about').center.z);
  });

  it('keeps the entrance aisle and spawn point clear', () => {
    for (const zone of ZONES) {
      const b = zoneBounds(zone);
      const blocksDoor = b.minX < ENTRANCE_WIDTH / 2 && b.maxX > -ENTRANCE_WIDTH / 2;
      expect(blocksDoor, zone.id).toBe(false);
      const containsSpawn =
        SPAWN.x >= b.minX && SPAWN.x <= b.maxX && SPAWN.z >= b.minZ && SPAWN.z <= b.maxZ;
      expect(containsSpawn, zone.id).toBe(false);
    }
  });

  it('gives each zone a distinct color', () => {
    expect(new Set(ZONES.map((z) => z.color)).size).toBe(ZONES.length);
  });

  it('throws for an unknown zone id', () => {
    expect(() => getZone('lobby' as never)).toThrow();
  });
});
