// Self-hosted "Press Start 2P" (SIL OFL 1.1) for signs and titles; Latin + Latin Extended
// cover English and Spanish (Ó, Ñ, ¿, ¡). Files load only when the font is used.
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/press-start-2p/latin-ext-400.css';
import './style.css';
import { projects } from './content/projects';
import { isWebGLAvailable } from './core/webgl';
import type { Game } from './game';
import { i18n } from './i18n';
import type { RecruiterMode } from './ui/recruiterMode';
import { routeUrl, wantsRecruiterMode } from './ui/route';

/** Document title and meta description follow the language (`lang` is set by i18n). */
function syncDocumentMeta(): void {
  document.title = i18n.t('meta.title');
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', i18n.t('meta.description'));
}

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene');
  const app = document.querySelector<HTMLElement>('#app');
  if (!canvas || !app) throw new Error('Missing #scene canvas or #app root');

  syncDocumentMeta();
  i18n.onChange(syncDocumentMeta);

  // Without WebGL the 3D hall cannot run: Recruiter Mode is the whole site (PROPOSAL §6.7).
  let webgl = isWebGLAvailable();
  let game: Promise<Game | null> | null = null;
  let recruiter: Promise<RecruiterMode> | null = null;

  const navigate = (toRecruiter: boolean): void => {
    history.pushState(null, '', routeUrl(location.href, toRecruiter));
    void sync();
  };

  // Recruiter Mode is lazy-loaded: most visitors start in the 3D hall.
  const getRecruiter = (): Promise<RecruiterMode> =>
    (recruiter ??= import('./ui/recruiterMode').then(({ createRecruiterMode }) =>
      createRecruiterMode({
        i18n,
        projects,
        onBack: webgl ? () => navigate(false) : null,
      }),
    ));

  const getGame = (): Promise<Game | null> =>
    (game ??= import('./game')
      .then(({ startGame }) =>
        startGame({ canvas, app, i18n, onRecruiterMode: () => navigate(true) }),
      )
      .catch((error: unknown) => {
        console.error('3D view failed to start; falling back to Recruiter Mode', error);
        webgl = false;
        app.replaceChildren();
        return null;
      }));

  async function sync(): Promise<void> {
    if (webgl && !wantsRecruiterMode(location)) {
      (await recruiter)?.close();
      const started = await getGame();
      if (started) {
        started.resume();
        return;
      }
    }
    (await game)?.pause();
    (await getRecruiter()).open();
  }

  window.addEventListener('popstate', () => void sync());
  window.addEventListener('hashchange', () => void sync());
  await sync();
}

void main();
