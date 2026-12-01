/**
 * Build-time fetch of the GitHub projects shown in the Projects zone (PROPOSAL §6.4).
 *
 * - With `GITHUB_TOKEN` (read-only, build environment only): GraphQL pinned repositories.
 * - Without a token, or when nothing is pinned: most recently pushed public, non-fork,
 *   non-archived repositories from the REST API.
 * - On any failure the existing `src/content/projects.generated.json` is kept and the script
 *   still exits 0, so a GitHub outage never breaks the build.
 *
 * The token is only sent in the Authorization header; it is never logged or written.
 * Run with `npm run fetch:projects` (Node 24 strips the TypeScript types natively).
 */
import { access, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  fromGraphqlNode,
  fromRestRepo,
  GITHUB_USER,
  PINNED_QUERY,
  type ProjectCard,
  type ProjectsFile,
  type RestRepo,
  selectRestRepos,
  topLanguages,
} from '../src/content/github.ts';

const OUTPUT_LABEL = 'src/content/projects.generated.json';
const OUTPUT = fileURLToPath(new URL(`../${OUTPUT_LABEL}`, import.meta.url));
const API = 'https://api.github.com';
const TIMEOUT_MS = 10_000;

const token = process.env.GITHUB_TOKEN?.trim() || undefined;

function log(message: string): void {
  console.log(`[fetch:projects] ${message}`);
}

function warn(message: string): void {
  console.warn(`[fetch:projects] warning: ${message}`);
}

/** Error text with the token masked, just in case a library ever echoes request details. */
function safeMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return token ? text.split(token).join('***') : text;
}

function headers(): Record<string, string> {
  const result: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio3d-build-script',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) result.Authorization = `Bearer ${token}`;
  return result;
}

async function requestJson(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...headers(), ...(init.headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${path.split('?')[0]} returned HTTP ${response.status}`,
    );
  }
  return response.json();
}

async function fetchPinned(): Promise<ProjectCard[]> {
  const body = (await requestJson('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: PINNED_QUERY, variables: { login: GITHUB_USER } }),
  })) as { data?: { user?: { pinnedItems?: { nodes?: unknown[] } } }; errors?: unknown[] };
  if (body.errors?.length) throw new Error('GraphQL query returned errors');
  const nodes = body.data?.user?.pinnedItems?.nodes ?? [];
  return nodes.map(fromGraphqlNode).filter((card) => card !== null);
}

async function fetchLanguages(repo: RestRepo): Promise<string[] | undefined> {
  try {
    const bytes = await requestJson(
      `/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}/languages`,
    );
    return topLanguages(bytes as Record<string, number>);
  } catch {
    return undefined; // fromRestRepo falls back to the primary language
  }
}

async function fetchRecent(): Promise<ProjectCard[]> {
  const repos = (await requestJson(
    `/users/${GITHUB_USER}/repos?sort=updated&per_page=30&type=owner`,
  )) as RestRepo[];
  if (!Array.isArray(repos)) throw new Error('unexpected REST response');
  const selected = selectRestRepos(repos);
  const languages = await Promise.all(selected.map(fetchLanguages));
  return selected.map((repo, i) => fromRestRepo(repo, languages[i]));
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function write(file: ProjectsFile): Promise<void> {
  await writeFile(OUTPUT, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
  log(
    `wrote ${file.projects.length} project(s) from ${file.source} repositories to ${OUTPUT_LABEL}`,
  );
}

async function main(): Promise<void> {
  let file: ProjectsFile | null = null;

  if (token) {
    try {
      const pinned = await fetchPinned();
      if (pinned.length > 0) file = { source: 'pinned', projects: pinned };
      else log('no pinned repositories; falling back to recent public repositories');
    } catch (error) {
      warn(`pinned repositories unavailable (${safeMessage(error)}); falling back to REST`);
    }
  } else {
    log('GITHUB_TOKEN not set; using recent public repositories (unauthenticated REST)');
  }

  if (!file) {
    try {
      file = { source: 'recent', projects: await fetchRecent() };
    } catch (error) {
      if (await exists(OUTPUT)) {
        warn(`GitHub fetch failed (${safeMessage(error)}); keeping the existing ${OUTPUT_LABEL}`);
      } else {
        warn(`GitHub fetch failed (${safeMessage(error)}); writing an empty project list`);
        await write({ source: 'recent', projects: [] });
      }
      return;
    }
  }

  await write(file);
}

main().catch((error: unknown) => {
  // Never fail the build because of GitHub; the last committed JSON stays in place.
  warn(`unexpected error (${safeMessage(error)}); keeping the existing ${OUTPUT_LABEL}`);
});
