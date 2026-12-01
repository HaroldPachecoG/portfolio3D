import {
  CanvasTexture,
  Color,
  type Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

/** Shared low-poly arcade palette (PROPOSAL §5). */
export const PALETTE = {
  magenta: 0xff2bd6,
  cyan: 0x22e6ff,
  yellow: 0xffd400,
  purple: 0x9b5cff,
  carpet: 0x1f0c36,
  wall: 0x2b1747,
  trim: 0x140821,
  signBoard: 0x0d0518,
  metal: 0x5a4a78,
  // Avatar and furniture tones.
  skin: 0xc98c5f,
  hair: 0x2a1a12,
  denim: 0x2e3f8f,
  wood: 0x7a4a2a,
  white: 0xf4ecff,
  red: 0xe8323c,
  green: 0x2fae5a,
} as const;

export type PaletteKey = keyof typeof PALETTE;

const solidCache = new Map<PaletteKey, MeshLambertMaterial>();
const neonCache = new Map<number, MeshBasicMaterial>();
let carpetMaterial: MeshLambertMaterial | null = null;

/** Flat-shaded, lit material for a palette color. Instances are shared across meshes. */
export function getMaterial(key: PaletteKey): MeshLambertMaterial {
  let material = solidCache.get(key);
  if (!material) {
    material = new MeshLambertMaterial({ color: PALETTE[key], flatShading: true });
    solidCache.set(key, material);
  }
  return material;
}

/** Unlit "neon" material for glowing strips and markings. Cached by color. */
export function getNeonMaterial(color: number): MeshBasicMaterial {
  let material = neonCache.get(color);
  if (!material) {
    material = new MeshBasicMaterial({ color });
    neonCache.set(color, material);
  }
  return material;
}

/** Unlit material that colors each vertex (one draw call for many differently colored parts). */
export const vertexColorNeon = new MeshBasicMaterial({ vertexColors: true });

/** White flat-shaded material for InstancedMesh props tinted per instance via `setColorAt`. */
export const instanceTintMaterial = new MeshLambertMaterial({ color: 0xffffff, flatShading: true });

/** Draws the dark-purple carpet tile with a simple space pattern (stars, planets, squiggles). */
function drawCarpetTile(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = new Color(PALETTE.carpet).getStyle();
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random so the pattern is stable between reloads.
  let seed = 7;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const accents = [PALETTE.magenta, PALETTE.cyan, PALETTE.yellow, PALETTE.purple];

  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = new Color(accents[i % accents.length]).getStyle();
    const s = 2 + Math.floor(rand() * 3);
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), s, s);
  }
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = new Color(accents[(i + 1) % accents.length]).getStyle();
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 6 + rand() * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  return canvas;
}

/** Carpet material with a repeating canvas texture; `repeat` is tiles across the floor. */
export function getCarpetMaterial(repeatX: number, repeatY: number): MeshLambertMaterial {
  if (!carpetMaterial) {
    const texture = new CanvasTexture(drawCarpetTile(256));
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    carpetMaterial = new MeshLambertMaterial({ map: texture });
  }
  return carpetMaterial;
}

/** Disposes every cached material (used when tearing down the scene). */
export function disposeMaterials(): void {
  const all: Material[] = [
    ...solidCache.values(),
    ...neonCache.values(),
    vertexColorNeon,
    instanceTintMaterial,
  ];
  for (const material of all) material.dispose();
  carpetMaterial?.map?.dispose();
  carpetMaterial?.dispose();
  solidCache.clear();
  neonCache.clear();
  carpetMaterial = null;
}
