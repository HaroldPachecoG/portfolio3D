import { formatPeriod, localize } from '../../content/format';
import { type Experience, profile } from '../../content/profile';
import type { Interactable } from '../../interaction/proximity';
import { bulletList, chips, h, section } from '../../ui/dom';
import type { PanelContent } from '../../ui/panel';
import { getMaterial, PALETTE } from '../materials';
import { addCabinet } from './cabinet';
import { drawScreen, drawText, type ZoneBuild, type ZoneContext, ZoneFrame } from './frame';

const SPACING = 1.6;
const ROW_Z = -3.2;

function experiencePanel(job: Experience, level: number): PanelContent {
  return ({ lang, t }) => {
    const current = job.period.to === null;
    return {
      kicker: `${t('arcade.level')} ${level}${current ? ` · ${t('arcade.nowPlaying')}` : ''}`,
      title: job.company,
      body: [
        h(
          'p',
          { className: 'panel__meta' },
          `${localize(job.role, lang)} · ${formatPeriod(job.period, lang, t('panel.present'))}`,
        ),
        section(
          t('panel.highlights'),
          bulletList(job.highlights.map((item) => localize(item, lang))),
        ),
        section(t('panel.stack'), chips(job.stack)),
      ],
    };
  };
}

/**
 * "Hall of Fame": one cabinet per employer in chronological order (LEVEL 1 on the visitor's
 * left). The current job glows yellow and reads "NOW PLAYING".
 */
export function buildExperienceZone(ctx: ZoneContext): ZoneBuild {
  const frame = new ZoneFrame(ctx);
  const t = (key: string): string => ctx.i18n.t(key);
  const jobs = profile.experience;
  const start = -((jobs.length - 1) * SPACING) / 2;

  const interactables: Interactable[] = jobs.map((job, index) => {
    const level = index + 1;
    const current = job.period.to === null;
    const accent = current ? PALETTE.yellow : PALETTE.magenta;
    const x = start + index * SPACING;

    const prop = addCabinet(frame, x, ROW_Z, 0, {
      body: getMaterial(current ? 'magenta' : 'purple'),
      accent,
      marquee: (c, w, hgt) => {
        drawScreen(c, w, hgt, accent);
        drawText(c, job.company.toUpperCase(), w / 2, hgt * 0.38, {
          maxWidth: w - 24,
          size: 30,
          color: accent,
        });
        drawText(c, `${t('arcade.level')} ${level}`, w / 2, hgt * 0.76, {
          maxWidth: w - 24,
          size: 16,
          color: PALETTE.cyan,
        });
      },
      screen: (c, w, hgt) => {
        drawScreen(c, w, hgt, PALETTE.cyan);
        drawText(c, `${t('arcade.level')} ${level}`, w / 2, hgt * 0.32, {
          maxWidth: w - 32,
          size: 34,
          color: PALETTE.yellow,
        });
        drawText(c, job.period.from.slice(0, 4), w / 2, hgt * 0.55, {
          maxWidth: w - 32,
          size: 18,
          color: PALETTE.cyan,
          glow: false,
        });
        drawText(c, t(current ? 'arcade.nowPlaying' : 'arcade.pressStart'), w / 2, hgt * 0.78, {
          maxWidth: w - 32,
          size: 18,
          color: current ? PALETTE.magenta : '#ffffff',
        });
      },
    });

    return {
      id: `experience-${level}`,
      position: prop.world(0, 1.25),
      radius: 0.85,
      labelKey: 'zones.experience',
      detail: () => job.company,
      open: () => experiencePanel(job, level),
    };
  });

  return frame.finish(interactables);
}
