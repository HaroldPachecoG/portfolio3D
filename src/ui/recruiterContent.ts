import { formatPeriod, localize } from '../content/format';
import type { ProjectCard } from '../content/github';
import type { Profile } from '../content/profile';
import type { Lang } from '../i18n';

/**
 * Recruiter Mode content (PROPOSAL §4.4, §6.7) as a plain element tree, so it can be tested
 * without a DOM and rendered with text nodes only (`recruiterMode.ts`).
 */

export type VChild = VNode | string;

export interface VNode {
  tag: keyof HTMLElementTagNameMap;
  attrs?: Record<string, string>;
  children?: VChild[];
}

function v(
  tag: keyof HTMLElementTagNameMap,
  attrs: Record<string, string> = {},
  ...children: (VChild | null | false)[]
): VNode {
  return { tag, attrs, children: children.filter((c): c is VChild => c !== null && c !== false) };
}

function link(href: string, text: string): VNode {
  return v('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

function list(items: readonly string[], className?: string): VNode {
  return v('ul', className ? { className } : {}, ...items.map((item) => v('li', {}, item)));
}

function section(id: string, heading: string, ...children: (VChild | null | false)[]): VNode {
  return v('section', { id, className: 'recruiter__section' }, v('h2', {}, heading), ...children);
}

export interface RecruiterDocContext {
  profile: Profile;
  projects: readonly ProjectCard[];
  lang: Lang;
  t: (key: string) => string;
}

export const CONTACT_SECTION_ID = 'recruiter-contact';

export function buildRecruiterDoc({ profile, projects, lang, t }: RecruiterDocContext): VNode {
  const l = (value: { es: string; en: string }): string => localize(value, lang);

  const header = v(
    'header',
    { className: 'recruiter__intro' },
    v('h1', { tabindex: '-1' }, profile.name),
    v('p', { className: 'recruiter__role' }, `${l(profile.title)} · ${l(profile.specialty)}`),
    v('p', {}, `${l(profile.location)} · ${l(profile.experienceLevel)}`),
  );

  const about = section(
    'recruiter-about',
    t('recruiter.about'),
    ...profile.summary.map((p) => v('p', {}, l(p))),
    v(
      'dl',
      { className: 'stats' },
      v('dt', {}, t('panel.languages')),
      v('dd', {}, profile.languages.map((x) => `${l(x.name)} (${l(x.level)})`).join(', ')),
      v('dt', {}, t('panel.education')),
      ...profile.education.map((e) => v('dd', {}, `${l(e.degree)} — ${e.school} (${e.period})`)),
      v('dt', {}, t('panel.focus')),
      v('dd', {}, profile.focus.map(l).join(', ')),
    ),
  );

  const experience = section(
    'recruiter-experience',
    t('recruiter.experience'),
    ...[...profile.experience]
      .reverse()
      .map((job) =>
        v(
          'article',
          { className: 'recruiter__item' },
          v('h3', { className: 'job' }, `${l(job.role)} — ${job.company}`),
          v(
            'p',
            { className: 'recruiter__meta' },
            formatPeriod(job.period, lang, t('panel.present')),
          ),
          list(job.highlights.map(l)),
          v('p', {}, `${t('panel.stack')}: ${job.stack.join(', ')}`),
        ),
      ),
  );

  const skills = section(
    'recruiter-skills',
    t('recruiter.skills'),
    ...profile.skills.flatMap((group) => [
      v('h3', {}, l(group.category)),
      list(group.items, 'chips'),
    ]),
  );

  const projectsSection = section(
    'recruiter-projects',
    t('recruiter.projects'),
    ...(projects.length > 0
      ? projects.map((project) =>
          v(
            'article',
            { className: 'recruiter__item' },
            v('h3', {}, project.name),
            project.description ? v('p', {}, project.description) : null,
            v(
              'p',
              { className: 'recruiter__meta' },
              [
                project.languages.length > 0
                  ? `${t('panel.mainLanguages')}: ${project.languages.join(', ')}`
                  : null,
                `${t('panel.stars')}: ${project.stars}`,
              ]
                .filter((part) => part !== null)
                .join(' · '),
            ),
            v(
              'ul',
              { className: 'panel__links' },
              v('li', {}, link(project.url, `${t('panel.repository')}: ${project.name}`)),
              project.homepage
                ? v('li', {}, link(project.homepage, `${t('panel.liveDemo')}: ${project.name}`))
                : null,
            ),
          ),
        )
      : [v('p', {}, t('panel.comingSoonText'))]),
    v('p', {}, link(profile.contact.github, t('panel.viewGithub'))),
  );

  const hobbies = section(
    'recruiter-hobbies',
    t('recruiter.hobbies'),
    ...profile.hobbies.map((hobby) =>
      v(
        'article',
        { className: 'recruiter__item' },
        v('h3', {}, l(hobby.title)),
        v('p', {}, l(hobby.text)),
        hobby.favorites?.length
          ? v('p', {}, `${t('panel.favorites')}: ${hobby.favorites.join(', ')}`)
          : null,
      ),
    ),
  );

  const { email, linkedin, github } = profile.contact;
  const contact = section(
    CONTACT_SECTION_ID,
    t('recruiter.contact'),
    v('p', {}, t('panel.contactIntro')),
    v(
      'ul',
      { className: 'panel__links' },
      v('li', {}, `${t('panel.email')}: `, v('a', { href: `mailto:${email}` }, email)),
      v('li', {}, 'LinkedIn: ', link(linkedin, linkedin.replace(/^https:\/\/(www\.)?/, ''))),
      v('li', {}, 'GitHub: ', link(github, github.replace(/^https:\/\//, ''))),
    ),
  );

  return v(
    'article',
    { className: 'recruiter__doc' },
    header,
    about,
    experience,
    skills,
    projectsSection,
    hobbies,
    contact,
  );
}
