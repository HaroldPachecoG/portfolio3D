/**
 * GitHub project data (PROPOSAL §6.4): pure transforms shared by the build-time fetch script
 * (`scripts/fetch-github-pinned.ts`) and the app, which reads `projects.generated.json`.
 * This module has no imports so Node can run the script with plain type stripping.
 */

/** One project shown on a cartridge in the Projects zone and in Recruiter Mode. */
export interface ProjectCard {
  name: string;
  description: string | null;
  /** Main languages, most used first (at most three). */
  languages: string[];
  stars: number;
  /** Repository page on github.com. */
  url: string;
  /** Live demo / homepage, when the repository declares one. */
  homepage: string | null;
}

/** Shape of `src/content/projects.generated.json`. */
export interface ProjectsFile {
  /** `pinned` from the GraphQL API, `recent` from the REST fallback. */
  source: 'pinned' | 'recent';
  projects: ProjectCard[];
}

export const GITHUB_USER = 'H4P0';
export const MAX_PROJECTS = 6;
export const MAX_LANGUAGES = 3;

/** Subset of a REST `GET /users/{user}/repos` item used here. */
export interface RestRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  private: boolean;
  pushed_at: string | null;
}

/** GraphQL query for up to six pinned repositories. */
export const PINNED_QUERY = `query($login: String!) {
  user(login: $login) {
    pinnedItems(first: ${MAX_PROJECTS}, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          description
          url
          homepageUrl
          stargazerCount
          primaryLanguage { name }
          languages(first: ${MAX_LANGUAGES}, orderBy: { field: SIZE, direction: DESC }) {
            nodes { name }
          }
        }
      }
    }
  }
}`;

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

/** http(s) URL normalized by `URL`; bare hosts get https. Anything else becomes null. */
export function safeUrl(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Language names from a `{ name: bytes }` map, most bytes first. */
export function topLanguages(bytes: Record<string, number>, limit = MAX_LANGUAGES): string[] {
  return Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name]) => name);
}

function names(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => (isObject(item) ? text(item.name) : null)).filter((n) => n !== null);
}

/** Maps a GraphQL pinned-item node; null when it is not a usable repository. */
export function fromGraphqlNode(node: unknown): ProjectCard | null {
  if (!isObject(node)) return null;
  const name = text(node.name);
  const url = safeUrl(node.url);
  if (!name || !url) return null;
  const languages = names(isObject(node.languages) ? node.languages.nodes : null);
  const primary = isObject(node.primaryLanguage) ? text(node.primaryLanguage.name) : null;
  return {
    name,
    description: text(node.description),
    languages: (languages.length > 0 ? languages : primary ? [primary] : []).slice(
      0,
      MAX_LANGUAGES,
    ),
    stars: typeof node.stargazerCount === 'number' ? node.stargazerCount : 0,
    url,
    homepage: safeUrl(node.homepageUrl),
  };
}

/** Maps a REST repository; `languages` comes from its languages endpoint when available. */
export function fromRestRepo(repo: RestRepo, languages?: readonly string[]): ProjectCard {
  const list =
    languages && languages.length > 0 ? [...languages] : repo.language ? [repo.language] : [];
  return {
    name: repo.name,
    description: text(repo.description),
    languages: list.slice(0, MAX_LANGUAGES),
    stars: repo.stargazers_count,
    url: safeUrl(repo.html_url) ?? `https://github.com/${GITHUB_USER}/${repo.name}`,
    homepage: safeUrl(repo.homepage),
  };
}

/**
 * Fallback selection when nothing is pinned: public, non-fork, non-archived repositories,
 * excluding the profile README repository, most recently pushed first.
 */
export function selectRestRepos(repos: readonly RestRepo[], user = GITHUB_USER): RestRepo[] {
  const time = (repo: RestRepo): number => (repo.pushed_at ? Date.parse(repo.pushed_at) || 0 : 0);
  return repos
    .filter((repo) => !repo.fork && !repo.archived && !repo.private)
    .filter((repo) => repo.name.toLowerCase() !== user.toLowerCase())
    .sort((a, b) => time(b) - time(a))
    .slice(0, MAX_PROJECTS);
}

function parseCard(value: unknown): ProjectCard | null {
  if (!isObject(value)) return null;
  const name = text(value.name);
  const url = safeUrl(value.url);
  if (!name || !url) return null;
  const languages = Array.isArray(value.languages)
    ? value.languages.filter((l): l is string => typeof l === 'string').slice(0, MAX_LANGUAGES)
    : [];
  return {
    name,
    description: text(value.description),
    languages,
    stars: typeof value.stars === 'number' && Number.isFinite(value.stars) ? value.stars : 0,
    url,
    homepage: safeUrl(value.homepage),
  };
}

/** Validates the generated JSON at runtime; malformed entries are skipped. */
export function parseProjectsFile(data: unknown): ProjectCard[] {
  if (!isObject(data) || !Array.isArray(data.projects)) return [];
  return data.projects
    .map(parseCard)
    .filter((card) => card !== null)
    .slice(0, MAX_PROJECTS);
}
