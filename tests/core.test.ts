import { describe, expect, it } from 'vitest';
import { clampPixelRatio, MAX_PIXEL_RATIO } from '../src/core/renderer';
import { clampDelta, MAX_DELTA_SECONDS } from '../src/core/loop';

describe('clampPixelRatio', () => {
  it('caps high-density screens at the maximum', () => {
    expect(clampPixelRatio(3)).toBe(MAX_PIXEL_RATIO);
  });

  it('keeps ratios inside the allowed range', () => {
    expect(clampPixelRatio(1.5)).toBe(1.5);
  });

  it('falls back to 1 for invalid or low values', () => {
    expect(clampPixelRatio(0)).toBe(1);
    expect(clampPixelRatio(Number.NaN)).toBe(1);
    expect(clampPixelRatio(0.5)).toBe(1);
  });
});

describe('clampDelta', () => {
  it('limits long stalls to the maximum step', () => {
    expect(clampDelta(5)).toBe(MAX_DELTA_SECONDS);
  });

  it('never returns a negative or invalid delta', () => {
    expect(clampDelta(-1)).toBe(0);
    expect(clampDelta(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('passes normal frame deltas through', () => {
    expect(clampDelta(1 / 60)).toBeCloseTo(1 / 60);
  });
});
