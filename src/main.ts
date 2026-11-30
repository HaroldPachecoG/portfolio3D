import './style.css';
import { Color, Fog, PerspectiveCamera, Scene } from 'three';
import { createRenderer } from './core/renderer';
import { createLoop } from './core/loop';
import { i18n } from './i18n';
import { createLoader } from './ui/loader';
import { ZONES } from './world/layout';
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
  loader.setProgress(0.45);
  await nextFrame();

  scene.add(buildLighting());
  loader.setProgress(0.6);
  await nextFrame();

  scene.add(buildSignage(ZONES, i18n).group);
  loader.setProgress(0.85);
  await nextFrame();

  // Static overview camera for now; the third-person follow camera arrives with the player (T3).
  const camera = new PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 22, 30);
  camera.lookAt(0, 0, -1);
  attachCamera(camera);

  renderer.compile(scene, camera);
  const loop = createLoop(
    () => {},
    () => renderer.render(scene, camera),
  );
  loop.start();
  await loader.complete();
}

void main();
