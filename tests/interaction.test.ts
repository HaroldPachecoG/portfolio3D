import { describe, expect, it } from 'vitest';
import { selectNearest } from '../src/interaction/proximity';
import { formatPeriod, localize } from '../src/content/format';
import { aisleYaw, footprintToWorld, localToWorld } from '../src/world/zones/frame';
import { getZone, ZONES } from '../src/world/layout';

describe('selectNearest', () => {
  const items = [
    { id: 'a', position: { x: 0, z: 0 }, radius: 1 },
    { id: 'b', position: { x: 3, z: 0 }, radius: 1.5 },
    { id: 'c', position: { x: 10, z: 10 }, radius: 0.5 },
  ];

  it('returns null when nothing is in range', () => {
    expect(selectNearest(items, { x: 6, z: 6 })).toBeNull();
    expect(selectNearest([], { x: 0, z: 0 })).toBeNull();
  });

  it('returns the item whose radius contains the player', () => {
    expect(selectNearest(items, { x: 0.5, z: 0 })?.id).toBe('a');
    expect(selectNearest(items, { x: 4.2, z: 0 })?.id).toBe('b');
  });

  it('includes the radius boundary', () => {
    expect(selectNearest(items, { x: 1, z: 0 })?.id).toBe('a');
  });

  it('prefers the closest item when several are in range', () => {
    expect(selectNearest(items, { x: 1.9, z: 0 })?.id).toBe('b');
    expect(selectNearest(items, { x: 0.9, z: 0 })?.id).toBe('a');
  });
});

describe('content formatting', () => {
  it('localizes values', () => {
    expect(localize({ es: 'Hola', en: 'Hello' }, 'es')).toBe('Hola');
    expect(localize({ es: 'Hola', en: 'Hello' }, 'en')).toBe('Hello');
  });

  it('formats year-only periods', () => {
    expect(formatPeriod({ from: '2020', to: '2021' }, 'en', 'Present')).toBe('2020 – 2021');
  });

  it('formats month periods per language', () => {
    expect(formatPeriod({ from: '2025-01', to: '2026-01' }, 'en', 'Present')).toBe(
      'Jan 2025 – Jan 2026',
    );
    expect(formatPeriod({ from: '2025-01', to: '2026-01' }, 'es', 'Actualidad')).toBe(
      'ene 2025 – ene 2026',
    );
  });

  it('uses the present label for the current position', () => {
    expect(formatPeriod({ from: '2026-03', to: null }, 'en', 'Present')).toBe('Mar 2026 – Present');
  });

  it('passes malformed dates through unchanged', () => {
    expect(formatPeriod({ from: 'soon', to: '2026-13' }, 'en', 'Present')).toBe('soon – 2026-13');
  });
});

describe('zone frame', () => {
  it('turns every zone towards the central aisle', () => {
    for (const zone of ZONES) {
      const back = localToWorld(zone, 0, -1);
      const front = localToWorld(zone, 0, 1);
      expect(Math.abs(front.x), zone.id).toBeLessThan(Math.abs(back.x));
    }
    expect(aisleYaw(getZone('experience'))).toBeCloseTo(Math.PI / 2);
    expect(aisleYaw(getZone('skills'))).toBeCloseTo(-Math.PI / 2);
  });

  it('maps the local origin to the zone center', () => {
    const zone = getZone('hobbies');
    const p = localToWorld(zone, 0, 0);
    expect(p.x).toBeCloseTo(zone.center.x);
    expect(p.z).toBeCloseTo(zone.center.z);
  });

  it('rotates footprints into world axes', () => {
    const zone = getZone('experience');
    const box = footprintToWorld(zone, 0, 0, 4, 1);
    expect(box.maxX - box.minX).toBeCloseTo(1);
    expect(box.maxZ - box.minZ).toBeCloseTo(4);
  });
});
