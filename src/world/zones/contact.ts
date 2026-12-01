import { profile } from '../../content/profile';
import { type ContactForm, createContactForm } from '../../ui/contactForm';
import { externalLink, h, section } from '../../ui/dom';
import type { PanelContent } from '../../ui/panel';
import { getMaterial, getNeonMaterial, PALETTE } from '../materials';
import { addCabinet } from './cabinet';
import { drawScreen, drawText, type ZoneBuild, type ZoneContext, ZoneFrame } from './frame';

/** Negative local X points toward the entrance wall, so the cabinet sits next to the exit. */
const CABINET_X = -2.2;
const CABINET_Z = -2.6;
const SCALE = 1.2;

/**
 * A fresh form per opening, created on first render (so building the panel content needs no
 * DOM) and reused across language changes so typed text survives.
 */
function contactPanel(): PanelContent {
  const { email, linkedin, github } = profile.contact;
  let form: ContactForm | null = null;
  return ({ t }) => {
    form ??= createContactForm();
    form.localize(t);
    return {
      kicker: t('zones.contact'),
      title: t('panel.contactTitle'),
      body: [
        h('p', {}, t('panel.contactIntro')),
        h(
          'ul',
          { className: 'panel__links' },
          h(
            'li',
            {},
            h('span', {}, `${t('panel.email')}: `),
            h('a', { href: `mailto:${email}` }, email),
          ),
          h(
            'li',
            {},
            h('span', {}, 'LinkedIn: '),
            externalLink(linkedin, linkedin.replace(/^https:\/\/(www\.)?/, '')),
          ),
          h(
            'li',
            {},
            h('span', {}, 'GitHub: '),
            externalLink(github, github.replace(/^https:\/\//, '')),
          ),
        ),
        section(t('form.title'), form.element),
      ],
    };
  };
}

/** Contact: the "CONTINUE? INSERT COIN" cabinet next to the exit, plus a coin changer. */
export function buildContactZone(ctx: ZoneContext): ZoneBuild {
  const frame = new ZoneFrame(ctx);
  const t = (key: string): string => ctx.i18n.t(key);

  const cabinet = addCabinet(frame, CABINET_X, CABINET_Z, 0, {
    body: getMaterial('purple'),
    accent: PALETTE.purple,
    scale: SCALE,
    marquee: (c, w, hgt) => {
      drawScreen(c, w, hgt, PALETTE.purple);
      drawText(c, t('zones.contact').toUpperCase(), w / 2, hgt / 2, {
        maxWidth: w - 24,
        size: 34,
        color: PALETTE.yellow,
      });
    },
    screen: (c, w, hgt) => {
      drawScreen(c, w, hgt, PALETTE.magenta);
      drawText(c, t('zones.contact').toUpperCase(), w / 2, hgt * 0.24, {
        maxWidth: w - 32,
        size: 30,
        color: PALETTE.cyan,
      });
      drawText(c, '9', w / 2, hgt * 0.52, { maxWidth: w - 32, size: 64, color: PALETTE.yellow });
      drawText(c, t('loader.insertCoin'), w / 2, hgt * 0.8, {
        maxWidth: w - 32,
        size: 20,
        color: PALETTE.magenta,
      });
    },
  });

  // Coin changer machine beside the cabinet.
  frame
    .prop(0.4, -3)
    .box(getMaterial('metal'), [0.8, 1.6, 0.6], [0, 0.8, 0])
    .box(getMaterial('trim'), [0.5, 0.3, 0.02], [0, 1.25, 0.31])
    .box(getNeonMaterial(PALETTE.yellow), [0.2, 0.2, 0.02], [0, 0.8, 0.31])
    .block(0.8, 0.6);

  return frame.finish([
    {
      id: 'contact',
      position: cabinet.world(0, 1.45),
      radius: 1.1,
      labelKey: 'zones.contact',
      open: contactPanel,
    },
  ]);
}
