/** Upper bound for a single frame delta, so a long stall never produces a huge simulation step. */
export const MAX_DELTA_SECONDS = 0.1;

export type UpdateFn = (deltaSeconds: number, elapsedSeconds: number) => void;
export type RenderFn = () => void;

export interface Loop {
  start(): void;
  stop(): void;
  readonly running: boolean;
}

/** Clamps a raw frame delta (in seconds) into [0, MAX_DELTA_SECONDS]. */
export function clampDelta(deltaSeconds: number, max = MAX_DELTA_SECONDS): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) return 0;
  return Math.min(deltaSeconds, max);
}

/**
 * requestAnimationFrame-based update/render loop.
 * Rendering pauses automatically while the document is hidden and resumes without a delta spike.
 */
export function createLoop(update: UpdateFn, render: RenderFn): Loop {
  let wanted = false;
  let frameId: number | null = null;
  let lastTime: number | null = null;
  let elapsed = 0;

  const frame = (now: number): void => {
    frameId = requestAnimationFrame(frame);
    const delta = lastTime === null ? 0 : clampDelta((now - lastTime) / 1000);
    lastTime = now;
    elapsed += delta;
    update(delta, elapsed);
    render();
  };

  const schedule = (): void => {
    if (frameId !== null || document.hidden) return;
    lastTime = null;
    frameId = requestAnimationFrame(frame);
  };

  const cancel = (): void => {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) cancel();
    else if (wanted) schedule();
  };

  return {
    start() {
      if (wanted) return;
      wanted = true;
      document.addEventListener('visibilitychange', onVisibilityChange);
      schedule();
    },
    stop() {
      wanted = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cancel();
    },
    get running() {
      return frameId !== null;
    },
  };
}
