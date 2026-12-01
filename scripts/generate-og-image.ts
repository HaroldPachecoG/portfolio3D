/**
 * Generates `public/og-image.png` (1200×630 social card) with no image dependencies:
 * a neon arcade frame, a perspective floor grid and a built-in 5×7 pixel font.
 * Run with `npm run generate:og` after changing the name or title.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const WIDTH = 1200;
const HEIGHT = 630;
type RGB = [number, number, number];

const COLORS = {
  bg: [0x1a, 0x0b, 0x2e],
  magenta: [0xff, 0x2b, 0xd6],
  cyan: [0x22, 0xe6, 0xff],
  yellow: [0xff, 0xd4, 0x00],
  white: [0xf4, 0xec, 0xff],
  grid: [0x6a, 0x1b, 0x7a],
} satisfies Record<string, RGB>;

/** 5×7 glyphs, one string per row ('#' = lit pixel). */
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

const pixels = new Uint8Array(WIDTH * HEIGHT * 3);

function setPixel(x: number, y: number, [r, g, b]: RGB): void {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
  const i = (Math.floor(y) * WIDTH + Math.floor(x)) * 3;
  pixels[i] = r;
  pixels[i + 1] = g;
  pixels[i + 2] = b;
}

function fillRect(x: number, y: number, w: number, h: number, color: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, color);
}

function strokeRect(x: number, y: number, w: number, h: number, t: number, color: RGB): void {
  fillRect(x, y, w, t, color);
  fillRect(x, y + h - t, w, t, color);
  fillRect(x, y, t, h, color);
  fillRect(x + w - t, y, t, h, color);
}

function line(x0: number, y0: number, x1: number, y1: number, color: RGB): void {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 2, 2, color);
  }
}

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(text: string, y: number, scale: number, color: RGB, shadow?: RGB): void {
  const x0 = Math.round((WIDTH - textWidth(text, scale)) / 2);
  const paint = (dx: number, dy: number, c: RGB): void => {
    [...text].forEach((char, i) => {
      const glyph = FONT[char];
      if (!glyph) throw new Error(`Missing glyph: ${char}`);
      glyph.forEach((row, gy) => {
        [...row].forEach((cell, gx) => {
          if (cell === '#') {
            fillRect(x0 + (i * 6 + gx) * scale + dx, y + gy * scale + dy, scale, scale, c);
          }
        });
      });
    });
  };
  if (shadow) paint(Math.ceil(scale / 2), Math.ceil(scale / 2), shadow);
  paint(0, 0, color);
}

// Background and a perspective floor grid converging on the horizon.
fillRect(0, 0, WIDTH, HEIGHT, COLORS.bg);
const horizon = 430;
for (let i = 0; i <= 8; i++) {
  const y = horizon + Math.round((i / 8) ** 2 * (HEIGHT - horizon));
  line(0, y, WIDTH, y, COLORS.grid);
}
for (let i = -12; i <= 12; i++) {
  line(WIDTH / 2 + i * 18, horizon, WIDTH / 2 + i * 160, HEIGHT, COLORS.grid);
}

// Deterministic "stars" above the horizon.
let seed = 7;
const random = (): number => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
for (let i = 0; i < 70; i++) {
  fillRect(Math.round(random() * WIDTH), Math.round(random() * (horizon - 40)), 4, 4, COLORS.white);
}

strokeRect(0, 0, WIDTH, HEIGHT, 12, COLORS.magenta);
strokeRect(24, 24, WIDTH - 48, HEIGHT - 48, 4, COLORS.cyan);

drawText('HAROLD PACHECO', 120, 10, COLORS.yellow, COLORS.magenta);
drawText('SENIOR FULLSTACK DEVELOPER', 240, 5, COLORS.cyan);
drawText('.NET & ANGULAR', 305, 5, COLORS.white);
drawText('3D ARCADE PORTFOLIO', 520, 4, COLORS.magenta);

// PNG encoding: 8-bit RGB, filter type 0 on every row.
function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(WIDTH, 0);
header.writeUInt32BE(HEIGHT, 4);
header[8] = 8; // bit depth
header[9] = 2; // color type: RGB
const raw = Buffer.alloc((WIDTH * 3 + 1) * HEIGHT);
for (let y = 0; y < HEIGHT; y++) {
  raw[y * (WIDTH * 3 + 1)] = 0;
  Buffer.from(pixels.buffer, y * WIDTH * 3, WIDTH * 3).copy(raw, y * (WIDTH * 3 + 1) + 1);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const output = fileURLToPath(new URL('../public/og-image.png', import.meta.url));
writeFileSync(output, png);
console.log(`[generate:og] wrote public/og-image.png (${png.length} bytes)`);
