import { DirectionalLight, Group, HemisphereLight, PointLight } from 'three';
import { HALL, WALL_HEIGHT } from './layout';
import { PALETTE } from './materials';

/**
 * Hall lighting (PROPOSAL §5): one hemisphere light, a few colored "neon" point lights,
 * and a single shadow-casting directional light.
 */
export function buildLighting(): Group {
  const lights = new Group();
  lights.name = 'lighting';

  lights.add(new HemisphereLight(0xb9a8ff, 0x2a1240, 1.6));

  const key = new DirectionalLight(0xfff1e0, 1.2);
  key.position.set(8, 22, 14);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const extent = Math.max(HALL.width, HALL.depth) / 2 + 2;
  key.shadow.camera.left = -extent;
  key.shadow.camera.right = extent;
  key.shadow.camera.top = extent;
  key.shadow.camera.bottom = -extent;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0005;
  lights.add(key);

  const y = WALL_HEIGHT - 1.5;
  const qx = HALL.width / 4;
  const qz = HALL.depth / 4;
  const accents: [number, number, number][] = [
    [PALETTE.magenta, -qx, -qz],
    [PALETTE.cyan, qx, -qz],
    [PALETTE.purple, -qx, qz],
    [PALETTE.yellow, qx, qz],
  ];
  for (const [color, x, z] of accents) {
    const light = new PointLight(color, 40, 22, 2);
    light.position.set(x, y, z);
    lights.add(light);
  }

  return lights;
}
