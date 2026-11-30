import { Color, Fog, PerspectiveCamera, Scene } from 'three';
import { projects } from './content/projects';
import { createInput } from './core/input';
import { createLoop } from './core/loop';
import { createRenderer } from './core/renderer';
import type { I18n } from './i18n';
import { createPrompt, type Interactable, selectNearest } from './interaction/proximity';
import { createCharacter } from './player/character';
import { createPlayerController, headingTowards } from './player/controller';
import { createFollowCamera } from './player/followCamera';
import { loadDisplayFont } from './ui/fonts';
import { createHud } from './ui/hud';
import { createLoader } from './ui/loader';
import { createPanel } from './ui/panel';
import { ColliderSet, hallColliders } from './world/colliders';
import { getZone, SPAWN, type ZoneId, zoneEntry, ZONES } from './world/layout';
import { buildLighting } from './world/lighting';
import { buildRoom } from './world/room';
import { buildSignage } from './world/signage';
import { buildZones } from './world/zones';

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

export interface Game {
  /** Stops rendering and input (e.g. while Recruiter Mode is shown). */
  pause(): void;
  resume(): void;
}

/** Builds the 3D arcade hall behind the "INSERT COIN" loader and starts the game loop. */
export async function startGame(options: {
  canvas: HTMLCanvasElement;
  app: HTMLElement;
  i18n: I18n;
  onRecruiterMode: () => void;
}): Promise<Game> {
  const { canvas, app, i18n } = options;
  const loader = createLoader(app, i18n);
  await nextFrame();

  const { renderer, attachCamera } = createRenderer(canvas);
  const scene = new Scene();
  scene.background = new Color('#1a0b2e');
  scene.fog = new Fog('#1a0b2e', 45, 90);
  loader.setProgress(0.2);
  await loadDisplayFont();

  scene.add(buildRoom());
  const colliders = new ColliderSet(hallColliders());
  loader.setProgress(0.45);
  await nextFrame();

  scene.add(buildLighting());
  loader.setProgress(0.6);
  await nextFrame();

  scene.add(buildSignage(ZONES, i18n).group);
  const zones = buildZones({ colliders, i18n });
  zones.projects.setProjects(projects);
  scene.add(zones.group);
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

  // Go-to-zone teleports are always instant: player and camera jump together.
  const teleport = (id: ZoneId): void => {
    const entry = zoneEntry(getZone(id));
    player.teleport(entry.position, entry.heading);
    follow.setYaw(entry.heading);
    follow.snap(player.position);
  };
  const hud = createHud(app, i18n, {
    onTeleport: teleport,
    onRecruiterMode: options.onRecruiterMode,
  });

  // Proximity prompt + overlay panel; player input and camera drag pause while a panel is open.
  let target: Interactable | null = null;
  const interact = (): void => {
    if (target && !panel.isOpen) panel.open(target.open());
  };
  const prompt = createPrompt(app, i18n, { touch: input.touch, onActivate: interact });
  const panel = createPanel(app, i18n, {
    onOpenChange: (open) => {
      input.setEnabled(!open);
      follow.setEnabled(!open);
      prompt.show(open ? null : target);
    },
  });
  input.onInteract(interact);
  loader.setProgress(0.9);
  await nextFrame();

  renderer.compile(scene, camera);
  const loop = createLoop(
    (delta) => {
      player.update(delta, input.getIntent(), follow.yaw);
      follow.update(delta, player.position);
      hud.update(player.position, player.heading);
      target = selectNearest(zones.interactables, player.position);
      prompt.show(panel.isOpen ? null : target);
    },
    () => renderer.render(scene, camera),
  );
  loop.start();
  await loader.complete();

  return {
    pause() {
      panel.close();
      loop.stop();
      input.setEnabled(false);
      follow.setEnabled(false);
    },
    resume() {
      input.setEnabled(true);
      follow.setEnabled(true);
      loop.start();
    },
  };
}
