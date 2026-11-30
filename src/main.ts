import './style.css';
import { Color, Fog, PerspectiveCamera, Scene } from 'three';
import { createRenderer } from './core/renderer';
import { createLoop } from './core/loop';
import { createInput } from './core/input';
import { i18n } from './i18n';
import { createCharacter } from './player/character';
import { createPlayerController, headingTowards } from './player/controller';
import { createFollowCamera } from './player/followCamera';
import { createLoader } from './ui/loader';
import { ColliderSet, hallColliders } from './world/colliders';
import { getZone, SPAWN, ZONES } from './world/layout';
import { buildLighting } from './world/lighting';
import { buildRoom } from './world/room';
import { buildSignage } from './world/signage';

/** Yields to the browser so the loader can paint between build stages. */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 50);
    requestAnimationFrame(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene');
  const app = document.querySelector<HTMLElement>('#app');
  if (!canvas || !app) throw new Error('Missing #scene canvas or #app root');

  const loader = createLoader(app, i18n);
  await nextFrame();

  const { renderer, attachCamera } = createRenderer(canvas);
  const scene = new Scene();
  scene.background = new Color('#1a0b2e');
  scene.fog = new Fog('#1a0b2e', 45, 90);
  loader.setProgress(0.2);
  await nextFrame();

  scene.add(buildRoom());
  const colliders = new ColliderSet(hallColliders());
  loader.setProgress(0.45);
  await nextFrame();

  scene.add(buildLighting());
  loader.setProgress(0.6);
  await nextFrame();

  scene.add(buildSignage(ZONES, i18n).group);
  loader.setProgress(0.75);
  await nextFrame();

  // Player spawns at the entrance, facing the About Me counter (PROPOSAL §4.1).
  const reducedMotion = prefersReducedMotion();
  const character = createCharacter({ reducedMotion });
  scene.add(character.root);
  const heading = headingTowards(SPAWN, getZone('about').center);
  const player = createPlayerController({ character, colliders, spawn: SPAWN, heading });

  const camera = new PerspectiveCamera(55, 1, 0.1, 200);
  attachCamera(camera);
  const follow = createFollowCamera(camera, canvas, { yaw: heading, reducedMotion });
  follow.snap(player.position);
  const input = createInput(app, i18n);
  loader.setProgress(0.9);
  await nextFrame();

  renderer.compile(scene, camera);
  const loop = createLoop(
    (delta) => {
      player.update(delta, input.getIntent(), follow.yaw);
      follow.update(delta, player.position);
    },
    () => renderer.render(scene, camera),
  );
  loop.start();
  await loader.complete();
}

void main();
