import { BoxGeometry, type BufferGeometry, Group, Mesh, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENTRANCE_WIDTH, HALL, WALL_HEIGHT, WALL_THICKNESS } from './layout';
import { getCarpetMaterial, getMaterial, getNeonMaterial, PALETTE } from './materials';

/** One axis-aligned box: center position and full size. */
interface BoxSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

function boxGeometry({ x, y, z, w, h, d }: BoxSpec): BoxGeometry {
  const geometry = new BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  return geometry;
}

/** Merges many boxes into a single geometry so they render in one draw call. */
function mergeBoxes(specs: BoxSpec[]): BufferGeometry {
  const parts = specs.map(boxGeometry);
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Failed to merge room geometry');
  return merged;
}

/** Wall boxes: full back and side walls, and a front wall split around the entrance. */
export function wallSpecs(): BoxSpec[] {
  const halfW = HALL.width / 2;
  const halfD = HALL.depth / 2;
  const t = WALL_THICKNESS;
  const y = WALL_HEIGHT / 2;
  const frontSegment = (HALL.width - ENTRANCE_WIDTH) / 2;
  return [
    { x: 0, y, z: -halfD + t / 2, w: HALL.width, h: WALL_HEIGHT, d: t },
    { x: -halfW + t / 2, y, z: 0, w: t, h: WALL_HEIGHT, d: HALL.depth },
    { x: halfW - t / 2, y, z: 0, w: t, h: WALL_HEIGHT, d: HALL.depth },
    {
      x: -halfW + frontSegment / 2,
      y,
      z: halfD - t / 2,
      w: frontSegment,
      h: WALL_HEIGHT,
      d: t,
    },
    { x: halfW - frontSegment / 2, y, z: halfD - t / 2, w: frontSegment, h: WALL_HEIGHT, d: t },
    // Lintel above the doorway.
    {
      x: 0,
      y: WALL_HEIGHT - 0.5,
      z: halfD - t / 2,
      w: ENTRANCE_WIDTH,
      h: 1,
      d: t,
    },
  ];
}

/** Thin neon strips along the inner base and top of the walls. */
function trimSpecs(y: number): BoxSpec[] {
  const halfW = HALL.width / 2 - WALL_THICKNESS;
  const halfD = HALL.depth / 2 - WALL_THICKNESS;
  const s = 0.12;
  const frontSegment = halfW - ENTRANCE_WIDTH / 2;
  return [
    { x: 0, y, z: -halfD - s / 2, w: halfW * 2, h: s, d: s },
    { x: -halfW - s / 2, y, z: 0, w: s, h: s, d: halfD * 2 },
    { x: halfW + s / 2, y, z: 0, w: s, h: s, d: halfD * 2 },
    { x: -halfW + frontSegment / 2, y, z: halfD + s / 2, w: frontSegment, h: s, d: s },
    { x: halfW - frontSegment / 2, y, z: halfD + s / 2, w: frontSegment, h: s, d: s },
  ];
}

/** Neon frame around the entrance doorway. */
function entranceFrameSpecs(): BoxSpec[] {
  const z = HALL.depth / 2 - WALL_THICKNESS - 0.08;
  const half = ENTRANCE_WIDTH / 2;
  const top = WALL_HEIGHT - 1;
  const s = 0.18;
  return [
    { x: -half, y: top / 2, z, w: s, h: top, d: s },
    { x: half, y: top / 2, z, w: s, h: top, d: s },
    { x: 0, y: top, z, w: ENTRANCE_WIDTH + s, h: s, d: s },
  ];
}

/**
 * Builds the hall shell: carpeted floor, walls (open top), neon trims and the entrance frame.
 * Everything with the same material is merged, so the room costs five draw calls.
 */
export function buildRoom(): Group {
  const room = new Group();
  room.name = 'room';

  const floor = new Mesh(
    new PlaneGeometry(HALL.width, HALL.depth),
    getCarpetMaterial(HALL.width / 4, HALL.depth / 4),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  room.add(floor);

  const walls = new Mesh(mergeBoxes(wallSpecs()), getMaterial('wall'));
  walls.castShadow = true;
  walls.receiveShadow = true;
  walls.name = 'walls';
  room.add(walls);

  const baseTrim = new Mesh(mergeBoxes(trimSpecs(0.1)), getNeonMaterial(PALETTE.cyan));
  baseTrim.name = 'trim-base';
  room.add(baseTrim);

  const topTrim = new Mesh(
    mergeBoxes(trimSpecs(WALL_HEIGHT - 0.1)),
    getNeonMaterial(PALETTE.magenta),
  );
  topTrim.name = 'trim-top';
  room.add(topTrim);

  const entrance = new Mesh(mergeBoxes(entranceFrameSpecs()), getNeonMaterial(PALETTE.yellow));
  entrance.name = 'entrance-frame';
  room.add(entrance);

  return room;
}
