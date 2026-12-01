import type { PerspectiveCamera } from 'three';
import { HALL, type Vec2, WALL_THICKNESS } from '../world/layout';

const DISTANCE = 7.5;
const LOOK_HEIGHT = 1.3;
const DEFAULT_PITCH = 0.42;
const MIN_PITCH = 0.12;
const MAX_PITCH = 1.1;
/** Radians of orbit per dragged pixel. */
const DRAG_SPEED = 0.006;
/** Follow smoothing rate (1/s). Reduced motion snaps instead of trailing behind. */
const FOLLOW_RATE = 7;

/**
 * Camera position relative to its target for a given horizontal heading (`yaw`, the
 * direction the camera looks), elevation angle and distance.
 */
export function cameraOffset(
  yaw: number,
  pitch: number,
  distance: number,
): { x: number; y: number; z: number } {
  const horizontal = Math.cos(pitch) * distance;
  return {
    x: -Math.sin(yaw) * horizontal,
    y: Math.sin(pitch) * distance,
    z: -Math.cos(yaw) * horizontal,
  };
}

/** Clamps a camera XZ position inside the hall walls so they never block the view. */
export function clampToHall(p: Vec2, margin: number): Vec2 {
  const halfW = HALL.width / 2 - WALL_THICKNESS - margin;
  const halfD = HALL.depth / 2 - WALL_THICKNESS - margin;
  return {
    x: Math.min(Math.max(p.x, -halfW), halfW),
    z: Math.min(Math.max(p.z, -halfD), halfD),
  };
}

export interface FollowCamera {
  /** Current horizontal heading of the camera (used for camera-relative movement). */
  readonly yaw: number;
  update(deltaSeconds: number, target: Readonly<Vec2>): void;
  /** Jumps to the resting position for `target` without smoothing. */
  snap(target: Readonly<Vec2>): void;
  /** Turns the camera to a new heading (teleports); call `snap` afterwards. */
  setYaw(yaw: number): void;
  /** Enables or disables pointer-drag orbiting (e.g. while a panel is open). */
  setEnabled(enabled: boolean): void;
  dispose(): void;
}

/**
 * Third-person camera that trails the player with exponential smoothing.
 * Dragging on `element` orbits around the player (yaw) and tilts it (pitch).
 */
export function createFollowCamera(
  camera: PerspectiveCamera,
  element: HTMLElement,
  options: { yaw: number; reducedMotion: boolean },
): FollowCamera {
  let yaw = options.yaw;
  let pitch = DEFAULT_PITCH;
  let enabled = true;
  let drag: { id: number; x: number; y: number } | null = null;
  const look = { x: 0, z: 0 };

  const place = (target: Readonly<Vec2>, t: number): void => {
    const offset = cameraOffset(yaw, pitch, DISTANCE);
    const desired = clampToHall({ x: target.x + offset.x, z: target.z + offset.z }, 0.6);
    camera.position.x += (desired.x - camera.position.x) * t;
    camera.position.y += (LOOK_HEIGHT + offset.y - camera.position.y) * t;
    camera.position.z += (desired.z - camera.position.z) * t;
    look.x += (target.x - look.x) * t;
    look.z += (target.z - look.z) * t;
    camera.lookAt(look.x, LOOK_HEIGHT, look.z);
  };

  const onDown = (event: PointerEvent): void => {
    if (!enabled || drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    element.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    yaw -= (event.clientX - drag.x) * DRAG_SPEED;
    pitch = Math.min(Math.max(pitch + (event.clientY - drag.y) * DRAG_SPEED, MIN_PITCH), MAX_PITCH);
    drag.x = event.clientX;
    drag.y = event.clientY;
  };
  const onUp = (event: PointerEvent): void => {
    if (drag && event.pointerId === drag.id) drag = null;
  };

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);

  return {
    get yaw() {
      return yaw;
    },
    update(dt, target) {
      place(target, options.reducedMotion ? 1 : 1 - Math.exp(-FOLLOW_RATE * dt));
    },
    snap(target) {
      place(target, 1);
    },
    setYaw(value) {
      yaw = value;
      drag = null;
    },
    setEnabled(value) {
      enabled = value;
      if (!value) drag = null;
    },
    dispose() {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
    },
  };
}
