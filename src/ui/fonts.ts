const DISPLAY_FONT = '16px "Press Start 2P"';

/**
 * Starts loading the display font and waits for it (bounded by `timeoutMs`), so canvas signs
 * drawn right after use it. Signs also redraw on `document.fonts.ready` as a backstop.
 */
export async function loadDisplayFont(timeoutMs = 2000): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const load = Promise.all([
    document.fonts.load(DISPLAY_FONT, 'ARCADE'),
    document.fonts.load(DISPLAY_FONT, 'ÓÑ¿¡'),
  ]).then(
    () => undefined,
    () => undefined,
  );
  await Promise.race([load, new Promise((resolve) => window.setTimeout(resolve, timeoutMs))]);
}
