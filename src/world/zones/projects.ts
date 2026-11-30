import { BoxGeometry } from 'three';
import { profile } from '../../content/profile';
import type { Interactable } from '../../interaction/proximity';
import { chips, externalLink, h, section, stats } from '../../ui/dom';
import type { PanelContent } from '../../ui/panel';
import { getMaterial, getNeonMaterial, instanceTintMaterial, PALETTE } from '../materials';
import { drawScreen, drawText, type ZoneBuild, type ZoneContext, ZoneFrame } from './frame';

/** One project shown on a cartridge (filled from GitHub data in T5). */
export interface ProjectCard {
  name: string;
  description: string | null;
  languages: string[];
  stars: number;
  url: string;
  homepage: string | null;
}

export interface ProjectsZone extends ZoneBuild {
  /** Replaces the cartridges' projects; slots without a project show "COMING SOON". */
  setProjects(projects: readonly ProjectCard[]): void;
}

export const PROJECT_SLOTS = 6;
const SLOT_SPACING = 1.25;
const WALL_Z = -4.6;
const CARTRIDGE_COLORS = [
  PALETTE.green,
  PALETTE.magenta,
  PALETTE.cyan,
  PALETTE.yellow,
  PALETTE.purple,
  PALETTE.red,
];

function comingSoonPanel(): PanelContent {
  return ({ t }) => ({
    kicker: t('zones.projects'),
    title: t('arcade.comingSoon'),
    body: [
      h('p', {}, t('panel.comingSoonText')),
      h('p', {}, externalLink(profile.contact.github, t('panel.viewGithub'))),
    ],
  });
}

function projectPanel(project: ProjectCard): PanelContent {
  return ({ t }) => ({
    kicker: t('zones.projects'),
    title: project.name,
    body: [
      project.description ? h('p', {}, project.description) : null,
      stats([[t('panel.stars'), String(project.stars)]]),
      project.languages.length > 0
        ? section(t('panel.mainLanguages'), chips(project.languages))
        : null,
      h(
        'ul',
        { className: 'panel__links' },
        h('li', {}, externalLink(project.url, t('panel.repository'))),
        project.homepage ? h('li', {}, externalLink(project.homepage, t('panel.liveDemo'))) : null,
      ),
    ].filter((node): node is HTMLElement => node !== null),
  });
}

/** Projects: a wall of giant cartridges, one slot per project (placeholders until T5 data). */
export function buildProjectsZone(ctx: ZoneContext): ProjectsZone {
  const frame = new ZoneFrame(ctx);
  const t = (key: string): string => ctx.i18n.t(key);
  let projects: readonly ProjectCard[] = [];

  const wall = frame.prop(0, WALL_Z);
  wall
    .box(getMaterial('signBoard'), [7.8, 2.7, 0.25], [0, 1.35, 0])
    .box(getNeonMaterial(PALETTE.green), [7.8, 0.06, 0.06], [0, 2.72, 0.12])
    .box(getMaterial('purple'), [7.8, 0.6, 0.7], [0, 0.3, 0.45])
    .box(getNeonMaterial(PALETTE.green), [7.8, 0.04, 0.04], [0, 0.55, 0.81])
    .block(7.8, 1.2, 0, 0.35);

  const start = -((PROJECT_SLOTS - 1) * SLOT_SPACING) / 2;
  const slots = Array.from({ length: PROJECT_SLOTS }, (_, i) => start + i * SLOT_SPACING);

  frame.instanced(
    new BoxGeometry(1, 1.25, 0.18),
    instanceTintMaterial,
    slots.map((x, i) => ({ position: wall.point(x, 1.45, 0.22), color: CARTRIDGE_COLORS[i]! })),
  );

  slots.forEach((x, i) => {
    // Cartridge grip ridges along the top.
    wall.box(getMaterial('trim'), [0.8, 0.05, 0.2], [x, 2.02, 0.22]);
    wall.label(0.8, 0.62, [x, 1.38, 0.312], (c, w, hgt) => {
      const project = projects[i];
      drawScreen(c, w, hgt, CARTRIDGE_COLORS[i]!);
      if (!project) {
        drawText(c, '?', w / 2, hgt * 0.4, { maxWidth: w - 20, size: 56, color: PALETTE.yellow });
        drawText(c, t('arcade.comingSoon'), w / 2, hgt * 0.78, {
          maxWidth: w - 20,
          size: 16,
          color: '#ffffff',
          glow: false,
        });
        return;
      }
      drawText(c, project.name.toUpperCase(), w / 2, hgt * 0.42, {
        maxWidth: w - 20,
        size: 22,
        color: PALETTE.yellow,
      });
      drawText(c, `★ ${project.stars}`, w / 2, hgt * 0.75, {
        maxWidth: w - 20,
        size: 16,
        color: PALETTE.cyan,
        glow: false,
      });
    });
  });

  const interactables: Interactable[] = slots.map((x, i) => ({
    id: `projects-${i}`,
    position: wall.world(x, 1.9),
    radius: 0.7,
    labelKey: 'zones.projects',
    detail: () => projects[i]?.name ?? t('arcade.comingSoon'),
    open: () => {
      const project = projects[i];
      return project ? projectPanel(project) : comingSoonPanel();
    },
  }));

  const build = frame.finish(interactables);
  return {
    ...build,
    setProjects(next) {
      projects = next.slice(0, PROJECT_SLOTS);
      frame.redrawLabels();
    },
  };
}
