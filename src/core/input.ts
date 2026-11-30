import type { I18n } from '../i18n';

/**
 * Movement intent in the player's local frame: `x` strafes right (+) / left (-),
 * `y` moves forward (+) / back (-). Length is at most 1 (analog for the joystick).
 */
export interface MoveIntent {
  x: number;
  y: number;
  run: boolean;
}

const IDLE: MoveIntent = { x: 0, y: 0, run: false };

/** Keyboard bindings by `KeyboardEvent.code`, so they work on any keyboard layout. */
export const KEY_BINDINGS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'],
  interact: ['KeyE'],
} as const;

const MOVEMENT_CODES = new Set<string>([
  ...KEY_BINDINGS.forward,
  ...KEY_BINDINGS.back,
  ...KEY_BINDINGS.left,
  ...KEY_BINDINGS.right,
]);

/** Fraction of the joystick radius ignored around the center. */
export const JOYSTICK_DEAD_ZONE = 0.15;
/** Fraction of the joystick radius from which the avatar runs. */
export const JOYSTICK_RUN_THRESHOLD = 0.9;

/** Scales (x, y) down so its length is at most `max`. */
export function clampLength(x: number, y: number, max = 1): { x: number; y: number } {
  const length = Math.hypot(x, y);
  if (length <= max || length === 0) return { x, y };
  return { x: (x / length) * max, y: (y / length) * max };
}

const anyPressed = (pressed: ReadonlySet<string>, codes: readonly string[]): boolean =>
  codes.some((code) => pressed.has(code));

/** Maps the set of held key codes to a normalized movement intent. */
export function keysToIntent(pressed: ReadonlySet<string>): MoveIntent {
  const x =
    (anyPressed(pressed, KEY_BINDINGS.right) ? 1 : 0) -
    (anyPressed(pressed, KEY_BINDINGS.left) ? 1 : 0);
  const y =
    (anyPressed(pressed, KEY_BINDINGS.forward) ? 1 : 0) -
    (anyPressed(pressed, KEY_BINDINGS.back) ? 1 : 0);
  const v = clampLength(x, y);
  return { x: v.x, y: v.y, run: anyPressed(pressed, KEY_BINDINGS.run) };
}

/**
 * Maps a joystick knob offset in screen pixels (dy grows downwards) to an analog intent.
 * Drags inside the dead zone are ignored; the rest is rescaled to [0, 1].
 */
export function joystickToIntent(
  dx: number,
  dy: number,
  radius: number,
  deadZone = JOYSTICK_DEAD_ZONE,
): MoveIntent {
  if (!(radius > 0)) return { ...IDLE };
  const raw = Math.min(Math.hypot(dx, dy) / radius, 1);
  if (raw < deadZone) return { ...IDLE };
  const scaled = (raw - deadZone) / (1 - deadZone);
  const length = Math.hypot(dx, dy);
  return {
    x: (dx / length) * scaled,
    y: (-dy / length) * scaled,
    run: raw >= JOYSTICK_RUN_THRESHOLD,
  };
}

/** Adds two intents (keyboard + joystick), clamped to unit length. */
export function mergeIntents(a: MoveIntent, b: MoveIntent): MoveIntent {
  const v = clampLength(a.x + b.x, a.y + b.y);
  return { x: v.x, y: v.y, run: a.run || b.run };
}

export function isInteractKey(code: string): boolean {
  return (KEY_BINDINGS.interact as readonly string[]).includes(code);
}

/** True when keystrokes belong to a form control rather than the game. */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

export function isCoarsePointer(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

export interface Input {
  /** Current movement intent (idle while disabled). */
  getIntent(): MoveIntent;
  /** Subscribes to interact presses (E key); returns an unsubscribe function. */
  onInteract(listener: () => void): () => void;
  /** Pauses or resumes player input (e.g. while a panel is open). */
  setEnabled(enabled: boolean): void;
  /** True when the touch joystick is shown (coarse pointer). */
  readonly touch: boolean;
  dispose(): void;
}

/**
 * Keyboard input on `window`, plus an on-screen joystick appended to `root`
 * that is only shown on coarse (touch) pointers.
 */
export function createInput(root: HTMLElement, i18n: I18n): Input {
  const pressed = new Set<string>();
  const interactListeners = new Set<() => void>();
  let enabled = true;
  let stick: MoveIntent = { ...IDLE };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!enabled || isEditableTarget(event.target)) return;
    if (isInteractKey(event.code)) {
      if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
        for (const listener of [...interactListeners]) listener();
      }
      return;
    }
    pressed.add(event.code);
    // Arrow keys would otherwise scroll the page on some browsers.
    if (MOVEMENT_CODES.has(event.code)) event.preventDefault();
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    pressed.delete(event.code);
  };
  const clear = (): void => {
    pressed.clear();
    stick = { ...IDLE };
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clear);

  const touch = isCoarsePointer();
  const joystick = touch ? createJoystick(root, i18n, (intent) => (stick = intent)) : null;

  return {
    getIntent: () => (enabled ? mergeIntents(keysToIntent(pressed), stick) : { ...IDLE }),
    onInteract(listener) {
      interactListeners.add(listener);
      return () => interactListeners.delete(listener);
    },
    setEnabled(value) {
      enabled = value;
      if (!value) {
        clear();
        joystick?.reset();
      }
      joystick?.setHidden(!value);
    },
    touch,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      joystick?.dispose();
    },
  };
}

interface Joystick {
  reset(): void;
  setHidden(hidden: boolean): void;
  dispose(): void;
}

/** Virtual thumb-stick (bottom-left). Reports intents through `onChange`. */
function createJoystick(
  root: HTMLElement,
  i18n: I18n,
  onChange: (intent: MoveIntent) => void,
): Joystick {
  const base = document.createElement('div');
  base.className = 'joystick';
  base.setAttribute('role', 'img');
  const knob = document.createElement('div');
  knob.className = 'joystick__knob';
  base.append(knob);
  root.append(base);

  const label = (): void => base.setAttribute('aria-label', i18n.t('controls.joystick'));
  label();
  const unsubscribe = i18n.onChange(label);

  let pointerId: number | null = null;

  const update = (event: PointerEvent): void => {
    const rect = base.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = event.clientX - (rect.left + radius);
    const dy = event.clientY - (rect.top + radius);
    const knobOffset = clampLength(dx, dy, radius);
    knob.style.transform = `translate(${knobOffset.x}px, ${knobOffset.y}px)`;
    onChange(joystickToIntent(dx, dy, radius));
  };
  const reset = (): void => {
    pointerId = null;
    knob.style.transform = '';
    onChange({ ...IDLE });
  };

  const onDown = (event: PointerEvent): void => {
    if (pointerId !== null) return;
    pointerId = event.pointerId;
    base.setPointerCapture(event.pointerId);
    update(event);
    event.preventDefault();
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId === pointerId) update(event);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId === pointerId) reset();
  };

  base.addEventListener('pointerdown', onDown);
  base.addEventListener('pointermove', onMove);
  base.addEventListener('pointerup', onUp);
  base.addEventListener('pointercancel', onUp);

  return {
    reset,
    setHidden(hidden) {
      base.hidden = hidden;
    },
    dispose() {
      unsubscribe();
      base.remove();
    },
  };
}
