import generated from './projects.generated.json';
import { parseProjectsFile, type ProjectCard } from './github';

/** GitHub projects fetched at build time (`npm run fetch:projects`), validated at load. */
export const projects: readonly ProjectCard[] = parseProjectsFile(generated);
