import { BoxGeometry, Group, Mesh, type Object3D } from 'three';
import { getMaterial, type PaletteKey } from '../world/materials';

export interface GaitPose {
  /** Leg rotation around X in radians (left leg; the right leg mirrors it). */
  legSwing: number;
  /** Arm rotation around X in radians (left arm; opposite to the left leg). */
  armSwing: number;
  /** Vertical body offset in world units. */
  bob: number;
  /** Forward torso lean in radians. */
  lean: number;
}

/**
 * Procedural walk/run pose. `speedRatio` is 0 when idle and 1 at full run speed.
 * Reduced motion keeps the limb swing (it conveys movement) but drops the body bob.
 */
export function gaitPose(phase: number, speedRatio: number, reducedMotion: boolean): GaitPose {
  const s = Math.min(Math.max(speedRatio, 0), 1);
  const swing = Math.sin(phase);
  return {
    legSwing: swing * 0.9 * s,
    armSwing: -swing * 0.75 * s,
    bob: reducedMotion ? 0 : Math.abs(swing) * 0.07 * s,
    lean: 0.14 * s,
  };
}

/** Stride frequency in radians per second for a given speed ratio. */
export function gaitFrequency(speedRatio: number): number {
  return 6 + 6 * Math.min(Math.max(speedRatio, 0), 1);
}

export interface Character {
  /** Root object: position on the floor, rotation.y is the heading (+Z is the face). */
  root: Group;
  /** Advances the procedural animation; `speedRatio` is current speed / run speed. */
  update(deltaSeconds: number, speedRatio: number): void;
  dispose(): void;
}

/**
 * Low-poly avatar built from boxes in palette colors: cap, face, T-shirt with a "1" badge,
 * jeans and sneakers. Limbs hang from pivot groups so they can swing.
 */
export function createCharacter(options: { reducedMotion: boolean }): Character {
  const geometries: BoxGeometry[] = [];
  const part = (
    parent: Object3D,
    color: PaletteKey,
    [w, h, d]: [number, number, number],
    [x, y, z]: [number, number, number],
  ): Mesh => {
    const geometry = new BoxGeometry(w, h, d);
    geometries.push(geometry);
    const mesh = new Mesh(geometry, getMaterial(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const pivot = (parent: Object3D, x: number, y: number, z = 0): Group => {
    const group = new Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };

  const root = new Group();
  root.name = 'player';
  const body = pivot(root, 0, 0);

  // Legs: jeans with sneakers, pivoting at the hips.
  const legs = [-1, 1].map((side) => {
    const leg = pivot(body, side * 0.11, 0.82);
    part(leg, 'denim', [0.17, 0.72, 0.2], [0, -0.36, 0]);
    part(leg, 'white', [0.19, 0.1, 0.3], [0, -0.77, 0.04]);
    return leg;
  });

  const torso = pivot(body, 0, 0.82);
  part(torso, 'denim', [0.42, 0.16, 0.24], [0, 0.05, 0]);
  part(torso, 'cyan', [0.46, 0.56, 0.26], [0, 0.4, 0]);
  part(torso, 'yellow', [0.14, 0.14, 0.02], [0.1, 0.48, 0.135]);

  // Arms hang from the shoulders: short sleeve plus skin-toned arm.
  const arms = [-1, 1].map((side) => {
    const arm = pivot(torso, side * 0.31, 0.62);
    part(arm, 'cyan', [0.16, 0.2, 0.17], [0, -0.08, 0]);
    part(arm, 'skin', [0.12, 0.46, 0.12], [0, -0.33, 0]);
    return arm;
  });

  // Head with hair, a cap (magenta crown, yellow brim) and a simple face on +Z.
  const head = pivot(torso, 0, 0.7);
  part(head, 'skin', [0.36, 0.36, 0.34], [0, 0.18, 0]);
  part(head, 'hair', [0.38, 0.14, 0.32], [0, 0.31, -0.03]);
  part(head, 'magenta', [0.4, 0.12, 0.38], [0, 0.4, 0]);
  part(head, 'yellow', [0.36, 0.04, 0.2], [0, 0.36, 0.25]);
  for (const side of [-1, 1]) part(head, 'trim', [0.05, 0.07, 0.02], [side * 0.08, 0.2, 0.175]);
  part(head, 'trim', [0.12, 0.025, 0.02], [0, 0.09, 0.175]);

  let phase = 0;
  let idleTime = 0;
  let smoothSpeed = 0;

  return {
    root,
    update(deltaSeconds, speedRatio) {
      smoothSpeed += (speedRatio - smoothSpeed) * (1 - Math.exp(-10 * deltaSeconds));
      if (smoothSpeed < 1e-3) smoothSpeed = 0;
      phase = (phase + deltaSeconds * gaitFrequency(smoothSpeed)) % (Math.PI * 2);
      idleTime += deltaSeconds;

      const pose = gaitPose(phase, smoothSpeed, options.reducedMotion);
      legs[0]!.rotation.x = pose.legSwing;
      legs[1]!.rotation.x = -pose.legSwing;
      arms[0]!.rotation.x = pose.armSwing;
      arms[1]!.rotation.x = -pose.armSwing;
      torso.rotation.x = pose.lean;
      body.position.y = pose.bob;
      // Gentle idle breathing (skipped for reduced motion).
      const breathe = options.reducedMotion
        ? 0
        : Math.sin(idleTime * 2) * 0.012 * (1 - smoothSpeed);
      torso.scale.y = 1 + breathe;
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
