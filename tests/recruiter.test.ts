import { describe, expect, it } from 'vitest';
import type { ProjectCard } from '../src/content/github';
import { profile } from '../src/content/profile';
import { createI18n, type Lang } from '../src/i18n/index';
import { buildRecruiterDoc, type VChild, type VNode } from '../src/ui/recruiterContent';
import { routeUrl, wantsRecruiterMode } from '../src/ui/route';

function textOf(node: VChild): string {
  if (typeof node === 'string') return node;
  return (node.children ?? []).map(textOf).join(' ');
}

function findAll(node: VChild, predicate: (n: VNode) => boolean): VNode[] {
  if (typeof node === 'string') return [];
  const own = predicate(node) ? [node] : [];
  return [...own, ...(node.children ?? []).flatMap((child) => findAll(child, predicate))];
}

const project: ProjectCard = {
  name: 'arcade-hall',
  description: 'A 3D portfolio',
  languages: ['TypeScript', 'GLSL'],
  stars: 7,
  url: 'https://github.com/H4P0/arcade-hall',
  homepage: 'https://arcade.example.dev/',
};

function doc(lang: Lang, projects: readonly ProjectCard[] = [project]): VNode {
  const i18n = createI18n({ storage: null, navigatorLanguage: lang, root: null });
  return buildRecruiterDoc({ profile, projects, lang, t: (key) => i18n.t(key) });
}

describe('buildRecruiterDoc', () => {
  it('has one h1 and the six sections in reading order', () => {
    const tree = doc('en');
    expect(findAll(tree, (n) => n.tag === 'h1')).toHaveLength(1);
    const ids = findAll(tree, (n) => n.tag === 'section').map((n) => n.attrs?.id);
    expect(ids).toEqual([
      'recruiter-about',
      'recruiter-experience',
      'recruiter-skills',
      'recruiter-projects',
      'recruiter-hobbies',
      'recruiter-contact',
    ]);
    for (const section of findAll(tree, (n) => n.tag === 'section')) {
      expect(section.children?.[0]).toMatchObject({ tag: 'h2' });
    }
  });

  it('includes the whole profile', () => {
    const text = textOf(doc('en'));
    expect(text).toContain(profile.name);
    for (const job of profile.experience) {
      expect(text).toContain(job.company);
      for (const highlight of job.highlights) expect(text).toContain(highlight.en);
    }
    for (const group of profile.skills)
      for (const item of group.items) expect(text).toContain(item);
    for (const hobby of profile.hobbies) {
      expect(text).toContain(hobby.title.en);
      for (const favorite of hobby.favorites ?? []) expect(text).toContain(favorite);
    }
    expect(text).toContain(profile.contact.email);
    expect(text).toContain(project.name);
    expect(text).toContain('TypeScript');
  });

  it('lists experience newest first', () => {
    const companies = findAll(doc('en'), (n) => n.tag === 'h3' && n.attrs?.className === 'job')
      .map(textOf)
      .map((text) => profile.experience.findIndex((job) => text.includes(job.company)));
    expect(companies).toEqual([...companies].sort((a, b) => b - a));
    expect(companies).toHaveLength(profile.experience.length);
  });

  it('follows the language', () => {
    const es = textOf(doc('es'));
    expect(es).toContain(profile.title.es);
    expect(es).toContain(profile.experience[0]!.highlights[0]!.es);
    expect(es).not.toContain(profile.experience[0]!.highlights[0]!.en);
  });

  it('opens external links safely and links the project repository and demo', () => {
    const links = findAll(doc('en'), (n) => n.tag === 'a');
    const hrefs = links.map((a) => a.attrs?.href);
    expect(hrefs).toContain(project.url);
    expect(hrefs).toContain(project.homepage);
    expect(hrefs).toContain(`mailto:${profile.contact.email}`);
    for (const a of links.filter((l) => l.attrs?.href?.startsWith('http'))) {
      expect(a.attrs).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' });
    }
  });

  it('shows a coming-soon note with the GitHub profile when there are no projects', () => {
    const tree = doc('en', []);
    const hrefs = findAll(tree, (n) => n.tag === 'a').map((a) => a.attrs?.href);
    expect(hrefs).toContain(profile.contact.github);
    expect(textOf(tree)).not.toContain(project.name);
  });
});

describe('recruiter route', () => {
  it('recognizes ?mode=recruiter and #recruiter', () => {
    expect(wantsRecruiterMode({ search: '?mode=recruiter', hash: '' })).toBe(true);
    expect(wantsRecruiterMode({ search: '', hash: '#recruiter' })).toBe(true);
    expect(wantsRecruiterMode({ search: '?mode=game', hash: '#about' })).toBe(false);
    expect(wantsRecruiterMode({ search: '', hash: '' })).toBe(false);
  });

  it('builds URLs that enter and leave Recruiter Mode', () => {
    const base = 'https://example.dev/?mode=recruiter&ref=cv';
    expect(routeUrl(base, true)).toBe('/?ref=cv#recruiter');
    expect(routeUrl(base, false)).toBe('/?ref=cv');
    expect(routeUrl('https://example.dev/#recruiter', false)).toBe('/');
    expect(routeUrl('https://example.dev/', true)).toBe('/#recruiter');
  });
});
