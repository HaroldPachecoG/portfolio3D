import { describe, expect, it } from 'vitest';
import {
  clampLength,
  isInteractKey,
  joystickToIntent,
  keysToIntent,
  mergeIntents,
} from '../src/core/input';

const keys = (...codes: string[]) => new Set(codes);

describe('keysToIntent', () => {
  it('is idle with no keys pressed', () => {
    expect(keysToIntent(keys())).toEqual({ x: 0, y: 0, run: false });
  });

  it('maps WASD and arrows to forward/back/left/right', () => {
    expect(keysToIntent(keys('KeyW'))).toMatchObject({ x: 0, y: 1 });
    expect(keysToIntent(keys('ArrowUp'))).toMatchObject({ x: 0, y: 1 });
    expect(keysToIntent(keys('KeyS'))).toMatchObject({ x: 0, y: -1 });
    expect(keysToIntent(keys('ArrowDown'))).toMatchObject({ x: 0, y: -1 });
    expect(keysToIntent(keys('KeyA'))).toMatchObject({ x: -1, y: 0 });
    expect(keysToIntent(keys('ArrowLeft'))).toMatchObject({ x: -1, y: 0 });
    expect(keysToIntent(keys('KeyD'))).toMatchObject({ x: 1, y: 0 });
    expect(keysToIntent(keys('ArrowRight'))).toMatchObject({ x: 1, y: 0 });
  });

  it('cancels opposite keys', () => {
    expect(keysToIntent(keys('KeyW', 'KeyS'))).toMatchObject({ x: 0, y: 0 });
    expect(keysToIntent(keys('KeyA', 'ArrowRight'))).toMatchObject({ x: 0, y: 0 });
  });

  it('normalizes diagonals to unit length', () => {
    const intent = keysToIntent(keys('KeyW', 'KeyD'));
    expect(Math.hypot(intent.x, intent.y)).toBeCloseTo(1);
    expect(intent.x).toBeCloseTo(Math.SQRT1_2);
    expect(intent.y).toBeCloseTo(Math.SQRT1_2);
  });

  it('runs while either Shift is held', () => {
    expect(keysToIntent(keys('KeyW', 'ShiftLeft')).run).toBe(true);
    expect(keysToIntent(keys('KeyW', 'ShiftRight')).run).toBe(true);
    expect(keysToIntent(keys('KeyW')).run).toBe(false);
  });
});

describe('joystickToIntent', () => {
  it('maps screen-up drags to forward movement', () => {
    const intent = joystickToIntent(0, -50, 50);
    expect(intent.x).toBeCloseTo(0);
    expect(intent.y).toBeCloseTo(1);
  });

  it('ignores small drags inside the dead zone', () => {
    expect(joystickToIntent(3, -3, 50)).toEqual({ x: 0, y: 0, run: false });
  });

  it('clamps drags beyond the radius to unit length', () => {
    const intent = joystickToIntent(200, 0, 50);
    expect(intent.x).toBeCloseTo(1);
    expect(intent.y).toBeCloseTo(0);
  });

  it('is analog between the dead zone and the rim', () => {
    const half = joystickToIntent(25, 0, 50);
    expect(half.x).toBeGreaterThan(0.2);
    expect(half.x).toBeLessThan(0.8);
    expect(half.run).toBe(false);
  });

  it('runs when pushed to the rim', () => {
    expect(joystickToIntent(0, -50, 50).run).toBe(true);
  });

  it('is idle for a degenerate radius', () => {
    expect(joystickToIntent(10, 10, 0)).toEqual({ x: 0, y: 0, run: false });
  });
});

describe('helpers', () => {
  it('clampLength keeps short vectors and shortens long ones', () => {
    expect(clampLength(0.3, 0.4)).toEqual({ x: 0.3, y: 0.4 });
    const long = clampLength(3, 4);
    expect(long.x).toBeCloseTo(0.6);
    expect(long.y).toBeCloseTo(0.8);
  });

  it('mergeIntents adds sources, clamps and keeps run from either', () => {
    const merged = mergeIntents({ x: 1, y: 0, run: false }, { x: 0, y: 1, run: true });
    expect(Math.hypot(merged.x, merged.y)).toBeCloseTo(1);
    expect(merged.run).toBe(true);
  });

  it('recognizes the interact key', () => {
    expect(isInteractKey('KeyE')).toBe(true);
    expect(isInteractKey('KeyQ')).toBe(false);
  });
});
