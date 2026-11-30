import { describe, expect, it } from 'vitest';
import { fitFontSize } from '../src/world/signage';
import { nextProgress } from '../src/ui/loader';
import { wallSpecs } from '../src/world/room';
import { ENTRANCE_WIDTH, HALL } from '../src/world/layout';

describe('fitFontSize', () => {
  const measure = (charCount: number) => (size: number) => charCount * size * 0.6;

  it('keeps the starting size when the text fits', () => {
    expect(fitFontSize(measure(4), 400, 64)).toBe(64);
  });

  it('shrinks long labels until they fit', () => {
    const size = fitFontSize(measure(16), 400, 64);
    expect(measure(16)(size)).toBeLessThanOrEqual(400);
    expect(size).toBeLessThan(64);
  });

  it('never goes below the minimum size', () => {
    expect(fitFontSize(measure(500), 400, 64, 16)).toBe(16);
  });
});

describe('nextProgress', () => {
  it('clamps to the 0..1 range', () => {
    expect(nextProgress(0, 2)).toBe(1);
    expect(nextProgress(0, -1)).toBe(0);
  });

  it('never moves backwards', () => {
    expect(nextProgress(0.6, 0.3)).toBe(0.6);
  });

  it('ignores invalid values', () => {
    expect(nextProgress(0.4, Number.NaN)).toBe(0.4);
  });
});

describe('wallSpecs', () => {
  it('leaves a doorway of the entrance width in the +Z wall', () => {
    const front = wallSpecs().filter((s) => s.z > 0 && s.h > 1);
    const covered = front.reduce((sum, s) => sum + s.w, 0);
    expect(covered).toBeCloseTo(HALL.width - ENTRANCE_WIDTH);
    for (const s of front) {
      const nearEdge = Math.min(Math.abs(s.x - s.w / 2), Math.abs(s.x + s.w / 2));
      expect(nearEdge).toBeGreaterThanOrEqual(ENTRANCE_WIDTH / 2 - 1e-9);
    }
  });
});
