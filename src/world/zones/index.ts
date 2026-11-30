import { Group } from 'three';
import type { I18n } from '../../i18n';
import type { Interactable } from '../../interaction/proximity';
import type { ColliderSet } from '../colliders';
import { getZone, type ZoneId } from '../layout';
import { buildAboutZone } from './about';
import { buildContactZone } from './contact';
import { buildExperienceZone } from './experience';
import type { ZoneBuild, ZoneContext } from './frame';
import { buildHobbiesZone } from './hobbies';
import { buildProjectsZone, type ProjectsZone } from './projects';
import { buildSkillsZone } from './skills';

export interface Zones {
  group: Group;
  interactables: Interactable[];
  projects: ProjectsZone;
  dispose(): void;
}

/** Builds all six zones, registering their colliders in `colliders`. */
export function buildZones(options: { colliders: ColliderSet; i18n: I18n }): Zones {
  const context = (id: ZoneId): ZoneContext => ({ ...options, zone: getZone(id) });
  const projects = buildProjectsZone(context('projects'));
  const builds: ZoneBuild[] = [
    buildAboutZone(context('about')),
    buildExperienceZone(context('experience')),
    buildSkillsZone(context('skills')),
    projects,
    buildHobbiesZone(context('hobbies')),
    buildContactZone(context('contact')),
  ];

  const group = new Group();
  group.name = 'zones';
  for (const build of builds) group.add(build.group);

  return {
    group,
    interactables: builds.flatMap((build) => build.interactables),
    projects,
    dispose() {
      for (const build of builds) build.dispose();
    },
  };
}
