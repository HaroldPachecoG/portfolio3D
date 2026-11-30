import { describe, expect, it } from 'vitest';
import generated from '../src/content/projects.generated.json';
import {
  fromGraphqlNode,
  fromRestRepo,
  MAX_PROJECTS,
  parseProjectsFile,
  type RestRepo,
  safeUrl,
  selectRestRepos,
  topLanguages,
} from '../src/content/github';

function restRepo(overrides: Partial<RestRepo> = {}): RestRepo {
  return {
    name: 'demo',
    description: 'A demo repo',
    html_url: 'https://github.com/H4P0/demo',
    homepage: null,
    language: 'TypeScript',
    stargazers_count: 3,
    fork: false,
    archived: false,
    private: false,
    pushed_at: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

describe('safeUrl', () => {
  it('keeps http(s) URLs and adds https to bare hosts', () => {
    expect(safeUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeUrl('http://example.com')).toBe('http://example.com/');
    expect(safeUrl('example.com')).toBe('https://example.com/');
  });

  it('rejects empty and non-http values', () => {
    expect(safeUrl('')).toBeNull();
    expect(safeUrl('   ')).toBeNull();
    expect(safeUrl(null)).toBeNull();
    expect(safeUrl(undefined)).toBeNull();
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('ftp://example.com')).toBeNull();
  });
});

describe('topLanguages', () => {
  it('orders languages by bytes and keeps the top three', () => {
    expect(topLanguages({ CSS: 10, TypeScript: 500, HTML: 40, Shell: 2 })).toEqual([
      'TypeScript',
      'HTML',
      'CSS',
    ]);
  });

  it('returns an empty list for an empty map', () => {
    expect(topLanguages({})).toEqual([]);
  });
});

describe('fromGraphqlNode', () => {
  it('maps a pinned repository node to a project card', () => {
    const card = fromGraphqlNode({
      name: 'arcade',
      description: '3D portfolio',
      url: 'https://github.com/H4P0/arcade',
      homepageUrl: 'arcade.example.dev',
      stargazerCount: 12,
      primaryLanguage: { name: 'TypeScript' },
      languages: { nodes: [{ name: 'TypeScript' }, { name: 'CSS' }] },
    });
    expect(card).toEqual({
      name: 'arcade',
      description: '3D portfolio',
      languages: ['TypeScript', 'CSS'],
      stars: 12,
      url: 'https://github.com/H4P0/arcade',
      homepage: 'https://arcade.example.dev/',
    });
  });

  it('falls back to the primary language and normalizes empty fields', () => {
    const card = fromGraphqlNode({
      name: 'tool',
      description: '  ',
      url: 'https://github.com/H4P0/tool',
      homepageUrl: '',
      stargazerCount: 0,
      primaryLanguage: { name: 'C#' },
      languages: { nodes: [] },
    });
    expect(card?.languages).toEqual(['C#']);
    expect(card?.description).toBeNull();
    expect(card?.homepage).toBeNull();
  });

  it('returns null for nodes that are not repositories', () => {
    expect(fromGraphqlNode({})).toBeNull();
    expect(fromGraphqlNode(null)).toBeNull();
  });
});

describe('fromRestRepo', () => {
  it('maps a REST repository, using fetched languages when given', () => {
    expect(
      fromRestRepo(restRepo({ homepage: 'https://demo.dev' }), ['TypeScript', 'HTML']),
    ).toEqual({
      name: 'demo',
      description: 'A demo repo',
      languages: ['TypeScript', 'HTML'],
      stars: 3,
      url: 'https://github.com/H4P0/demo',
      homepage: 'https://demo.dev/',
    });
  });

  it('uses the primary language when no language list is available', () => {
    expect(fromRestRepo(restRepo()).languages).toEqual(['TypeScript']);
    expect(fromRestRepo(restRepo({ language: null })).languages).toEqual([]);
  });
});

describe('selectRestRepos', () => {
  it('drops forks, archived, private and profile-README repos and keeps the newest six', () => {
    const repos = [
      restRepo({ name: 'fork', fork: true }),
      restRepo({ name: 'old', archived: true }),
      restRepo({ name: 'secret', private: true }),
      restRepo({ name: 'H4P0' }),
      ...Array.from({ length: 8 }, (_, i) =>
        restRepo({ name: `r${i}`, pushed_at: `2026-0${i + 1}-01T00:00:00Z` }),
      ),
    ];
    const selected = selectRestRepos(repos, 'h4p0');
    expect(selected).toHaveLength(MAX_PROJECTS);
    expect(selected.map((r) => r.name)).toEqual(['r7', 'r6', 'r5', 'r4', 'r3', 'r2']);
  });
});

describe('parseProjectsFile', () => {
  const valid = {
    name: 'demo',
    description: null,
    languages: ['Go'],
    stars: 1,
    url: 'https://github.com/H4P0/demo',
    homepage: null,
  };

  it('accepts the generated file shape', () => {
    expect(parseProjectsFile({ source: 'recent', projects: [valid] })).toEqual([valid]);
  });

  it('skips malformed entries and unsafe links, and caps the list', () => {
    const projects = [
      valid,
      { ...valid, name: 42 },
      { ...valid, url: 'javascript:alert(1)' },
      { ...valid, homepage: 'javascript:alert(1)' },
      ...Array.from({ length: 10 }, (_, i) => ({ ...valid, name: `p${i}` })),
    ];
    const parsed = parseProjectsFile({ projects });
    expect(parsed).toHaveLength(MAX_PROJECTS);
    expect(parsed[0]).toEqual(valid);
    expect(parsed[1]).toEqual({ ...valid, homepage: null });
  });

  it('returns an empty list for anything else', () => {
    expect(parseProjectsFile(null)).toEqual([]);
    expect(parseProjectsFile({ projects: 'nope' })).toEqual([]);
  });
});

describe('committed projects.generated.json', () => {
  it('is fully valid for the Projects zone', () => {
    expect(generated.projects.length).toBeLessThanOrEqual(MAX_PROJECTS);
    expect(parseProjectsFile(generated)).toEqual(generated.projects);
  });
});
