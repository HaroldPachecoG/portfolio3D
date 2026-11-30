import { Color, PerspectiveCamera, Scene } from 'three';
import { createRenderer } from './core/renderer';
import { createLoop } from './core/loop';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) throw new Error('Missing #scene canvas');

const { renderer, attachCamera } = createRenderer(canvas);
const scene = new Scene();
scene.background = new Color('#1a0b2e');

const camera = new PerspectiveCamera(50, 1, 0.1, 200);
camera.position.set(0, 18, 28);
camera.lookAt(0, 0, 0);
attachCamera(camera);

const loop = createLoop(
  () => {},
  () => renderer.render(scene, camera),
);
loop.start();
