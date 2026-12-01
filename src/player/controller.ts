import type { MoveIntent } from '../core/input';
import type { ColliderSet } from '../world/colliders';
import type { Vec2 } from '../world/layout';
import type { Character } from './character';

export const WALK_SPEED = 3.2;
export const RUN_SPEED = 6.5;
export const PLAYER_RADIUS = 0.35;
/** Exponential smoothing rates (1/s) for turning and acceleration. */
const TURN_RATE = 12;
const ACCEL_RATE = 12;

/**
 * Converts a local intent into a world XZ direction relative to the camera.
 * `yaw` is the camera's horizontal heading: its forward vector is (sin yaw, cos yaw).
 */
export function cameraRelativeMove(intent: { x: number; y: number }, yaw: number): Vec2 {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  // Right vector of a Y-up camera looking along (fx, fz).
  const rx = -fz;
  const rz = fx;
  return { x: fx * intent.y + rx * intent.x, z: fz * intent.y + rz * intent.x };
}

/** Signed smallest rotation from `from` to `to`, in (-PI, PI]. */
export function shortestAngle(from: number, to: number): number {
  const twoPi = Math.PI * 2;
  let delta = (to - from) % twoPi;
  if (delta > Math.PI) delta -= twoPi;
  if (delta <= -Math.PI) delta += twoPi;
  return delta;
}

/** Frame-rate independent exponential approach. */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/** Like `damp` but along the shortest arc between two angles. */
export function dampAngle(current: number, target: number, rate: number, dt: number): number {
  return current + shortestAngle(current, target) * (1 - Math.exp(-rate * dt));
}

/** Heading (rotation.y) that points the avatar's +Z face from `from` towards `to`. */
export function headingTowards(from: Vec2, to: Vec2): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export interface PlayerController {
  readonly position: Readonly<Vec2>;
  readonly heading: number;
  /** Advances movement; `cameraYaw` makes input camera-relative. */
  update(deltaSeconds: number, intent: MoveIntent, cameraYaw: number): void;
  /** Moves the player instantly (spawn, future go-to-zone). */
  teleport(position: Vec2, heading?: number): void;
}

export function createPlayerController(options: {
  character: Character;
  colliders: ColliderSet;
  spawn: Vec2;
  heading: number;
}): PlayerController {
  const { character, colliders } = options;
  const position = { x: options.spawn.x, z: options.spawn.z };
  const velocity = { x: 0, z: 0 };
  let heading = options.heading;

  const sync = (): void => {
    character.root.position.set(position.x, 0, position.z);
    character.root.rotation.y = heading;
  };
  sync();

  return {
    get position() {
      return position;
    },
    get heading() {
      return heading;
    },
    update(dt, intent, cameraYaw) {
      const direction = cameraRelativeMove(intent, cameraYaw);
      const speed = intent.run ? RUN_SPEED : WALK_SPEED;
      velocity.x = damp(velocity.x, direction.x * speed, ACCEL_RATE, dt);
      velocity.z = damp(velocity.z, direction.z * speed, ACCEL_RATE, dt);

      const next = colliders.move(position, velocity.x * dt, velocity.z * dt, PLAYER_RADIUS);
      // Use the actual displacement so walking into a wall does not animate a full run.
      const actualSpeed = dt > 0 ? Math.hypot(next.x - position.x, next.z - position.z) / dt : 0;
      position.x = next.x;
      position.z = next.z;

      if (Math.hypot(direction.x, direction.z) > 0.05) {
        heading = dampAngle(heading, Math.atan2(direction.x, direction.z), TURN_RATE, dt);
      }
      sync();
      character.update(dt, Math.min(actualSpeed / RUN_SPEED, 1));
    },
    teleport(target, newHeading) {
      position.x = target.x;
      position.z = target.z;
      velocity.x = 0;
      velocity.z = 0;
      if (newHeading !== undefined) heading = newHeading;
      sync();
    },
  };
}
