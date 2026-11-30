import { PCFSoftShadowMap, PerspectiveCamera, SRGBColorSpace, WebGLRenderer } from 'three';

/** Maximum device pixel ratio used for rendering (performance budget, PROPOSAL §6.5). */
export const MAX_PIXEL_RATIO = 2;

/** Clamps a device pixel ratio to the range [1, MAX_PIXEL_RATIO]. */
export function clampPixelRatio(ratio: number, max = MAX_PIXEL_RATIO): number {
  if (!Number.isFinite(ratio) || ratio <= 0) return 1;
  return Math.min(Math.max(ratio, 1), max);
}

export interface RendererHandle {
  renderer: WebGLRenderer;
  /** Registers a camera whose aspect ratio follows the viewport size. */
  attachCamera(camera: PerspectiveCamera): void;
  dispose(): void;
}

/** Creates the WebGL renderer bound to the given canvas and keeps it sized to the window. */
export function createRenderer(canvas: HTMLCanvasElement): RendererHandle {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const cameras = new Set<PerspectiveCamera>();

  const resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(clampPixelRatio(window.devicePixelRatio));
    renderer.setSize(width, height, false);
    for (const camera of cameras) {
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    }
  };

  resize();
  window.addEventListener('resize', resize);

  return {
    renderer,
    attachCamera(camera) {
      cameras.add(camera);
      resize();
    },
    dispose() {
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
