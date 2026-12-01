/**
 * Floor plan of the arcade hall (PROPOSAL §4.1). Units are meters-ish world units.
 * X runs left (-) to right (+); Z runs from the back wall (-) to the entrance (+).
 */

export const HALL = { width: 40, depth: 30 } as const;
export const WALL_HEIGHT = 6;
export const WALL_THICKNESS = 0.5;
/** Width of the doorway cut into the +Z wall, centered on x = 0. */
export const ENTRANCE_WIDTH = 6;

export const ZONE_IDS = [
  'about',
  'experience',
  'skills',
  'projects',
  'hobbies',
  'contact',
] as const;
export type ZoneId = (typeof ZONE_IDS)[number];

export interface Vec2 {
  x: number;
  z: number;
}

export interface ZoneDef {
  id: ZoneId;
  /** Center of the zone on the floor (XZ plane). */
  center: Vec2;
  /** Footprint: w along X, d along Z. */
  size: { w: number; d: number };
  /** Neon accent color used for floor markings and the hanging sign. */
  color: number;
}

export const ZONE_COLORS: Record<ZoneId, number> = {
  about: 0xffd400,
  experience: 0xff2bd6,
  skills: 0x22e6ff,
  projects: 0x7dff4a,
  hobbies: 0xff8a1f,
  contact: 0xb07cff,
};

const ZONE_SIZE = { w: 12, d: 8 } as const;
const SIDE_X = 13;

function zone(id: ZoneId, x: number, z: number): ZoneDef {
  return { id, center: { x, z }, size: { ...ZONE_SIZE }, color: ZONE_COLORS[id] };
}

/** Left column: projects / experience / contact. Right column: hobbies / skills / about. */
export const ZONES: readonly ZoneDef[] = [
  zone('projects', -SIDE_X, -9),
  zone('hobbies', SIDE_X, -9),
  zone('experience', -SIDE_X, 0),
  zone('skills', SIDE_X, 0),
  zone('contact', -SIDE_X, 9),
  zone('about', SIDE_X, 9),
];

/** Player spawn just inside the entrance (used from T3 on). */
export const SPAWN: Vec2 = { x: 0, z: HALL.depth / 2 - 3 };

export function getZone(id: ZoneId): ZoneDef {
  const found = ZONES.find((z) => z.id === id);
  if (!found) throw new Error(`Unknown zone: ${id}`);
  return found;
}

/** Axis-aligned bounds of a zone footprint on the XZ plane. */
export function zoneBounds(z: ZoneDef): { minX: number; maxX: number; minZ: number; maxZ: number } {
  return {
    minX: z.center.x - z.size.w / 2,
    maxX: z.center.x + z.size.w / 2,
    minZ: z.center.z - z.size.d / 2,
    maxZ: z.center.z + z.size.d / 2,
  };
}

/** Distance between a zone's aisle-side edge and its go-to-zone entry point. */
const ENTRY_GAP = 1;

/**
 * Go-to-zone teleport target (PROPOSAL §4.4): a spot in the central aisle just outside the
 * zone's aisle-facing edge, with a heading that faces the zone center.
 */
export function zoneEntry(zone: ZoneDef): { position: Vec2; heading: number } {
  const towardsAisle = zone.center.x < 0 ? 1 : -1;
  const position = {
    x: zone.center.x + towardsAisle * (zone.size.w / 2 + ENTRY_GAP),
    z: zone.center.z,
  };
  return {
    position,
    heading: Math.atan2(zone.center.x - position.x, zone.center.z - position.z),
  };
}
