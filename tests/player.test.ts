import { describe, expect, it } from 'vitest';
import {
  cameraRelativeMove,
  dampAngle,
  headingTowards,
  shortestAngle,
} from '../src/player/controller';
import { gaitPose } from '../src/player/character';
import { cameraOffset, clampToHall } from '../src/player/followCamera';
import { HALL, WALL_THICKNESS } from '../src/world/layout';

describe('cameraRelativeMove', () => {
  it('moves forward along the camera heading', () => {
    // Camera looking down -Z (yaw = PI): forward input goes to -Z.
    const move = cameraRelativeMove({ x: 0, y: 1 }, Math.PI);
    expect(move.x).toBeCloseTo(0);
    expect(move.z).toBeCloseTo(-1);
  });

  it('strafes to the camera right', () => {
    const move = cameraRelativeMove({ x: 1, y: 0 }, Math.PI);
    expect(move.x).toBeCloseTo(1);
    expect(move.z).toBeCloseTo(0);
  });

  it('rotates with the camera', () => {
    const move = cameraRelativeMove({ x: 0, y: 1 }, Math.PI / 2);
    expect(move.x).toBeCloseTo(1);
    expect(move.z).toBeCloseTo(0);
  });
});

describe('angles', () => {
  it('shortestAngle wraps across +/-PI', () => {
    expect(shortestAngle(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
    expect(shortestAngle(0.1, -0.1)).toBeCloseTo(-0.2);
  });

  it('dampAngle approaches the target without overshooting', () => {
    const next = dampAngle(0, 1, 10, 0.016);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1);
    expect(dampAngle(0, 1, 10, 10)).toBeCloseTo(1);
  });

  it('headingTowards points the avatar forward axis at a target', () => {
    expect(headingTowards({ x: 0, z: 0 }, { x: 0, z: 5 })).toBeCloseTo(0);
    expect(headingTowards({ x: 0, z: 0 }, { x: 5, z: 0 })).toBeCloseTo(Math.PI / 2);
  });
});

describe('gaitPose', () => {
  it('is still when idle', () => {
    const pose = gaitPose(1.3, 0, false);
    expect(pose.legSwing).toBeCloseTo(0);
    expect(pose.armSwing).toBeCloseTo(0);
  });

  it('swings limbs more when running than walking', () => {
    const phase = Math.PI / 2;
    expect(Math.abs(gaitPose(phase, 1, false).legSwing)).toBeGreaterThan(
      Math.abs(gaitPose(phase, 0.4, false).legSwing),
    );
  });

  it('drops the head bob for reduced motion', () => {
    expect(gaitPose(Math.PI / 2, 1, true).bob).toBe(0);
    expect(gaitPose(Math.PI / 2, 1, false).bob).toBeGreaterThan(0);
  });
});

describe('follow camera helpers', () => {
  it('places the camera behind and above the target', () => {
    const offset = cameraOffset(Math.PI, 0.4, 8);
    expect(offset.z).toBeGreaterThan(0); // looking down -Z, so the camera sits at +Z
    expect(offset.x).toBeCloseTo(0);
    expect(offset.y).toBeGreaterThan(0);
  });

  it('keeps the camera inside the hall', () => {
    const p = clampToHall({ x: 100, z: -100 }, 0.5);
    expect(p.x).toBeLessThanOrEqual(HALL.width / 2 - WALL_THICKNESS - 0.5);
    expect(p.z).toBeGreaterThanOrEqual(-(HALL.depth / 2 - WALL_THICKNESS - 0.5));
  });
});
