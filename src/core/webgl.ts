// Kept apart from renderer.ts so checking support does not pull three.js into the entry chunk.

/** True when the browser can create a WebGL2 context (required by three.js r163+). */
export function isWebGLAvailable(): boolean {
  try {
    if (typeof WebGL2RenderingContext === 'undefined') return false;
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}
