# Portfolio3D: Arcade Hall

Harold Pacheco's portfolio as a walkable, low-poly 3D arcade hall. Visitors walk a
third-person avatar between six zones (About Me, Hall of Fame, Tech Stack, Projects, Chill
Corner and Continue?), open accessible overlay panels, and can switch to a flat
**Recruiter Mode** at any time. The site is bilingual (Spanish / English).

The full design is in [`docs/PROPOSAL.md`](docs/PROPOSAL.md).

## Stack

- [three.js](https://threejs.org/) with plain TypeScript (no framework); every prop is built
  in code, with no external 3D models.
- [Vite](https://vite.dev/) for dev server and build, [Vitest](https://vitest.dev/) for tests,
  ESLint and Prettier.
- Self-hosted "Press Start 2P" font (SIL Open Font License) via `@fontsource/press-start-2p`.
- Hosted on [Netlify](https://www.netlify.com/), with Netlify Forms for the contact form.

## Scripts

Requires Node.js 24 or newer.

| Command                  | What it does                                                         |
| ------------------------ | -------------------------------------------------------------------- |
| `npm install`            | Install dependencies.                                                |
| `npm run dev`            | Start the Vite dev server.                                           |
| `npm run build`          | Fetch GitHub projects (`prebuild`), type-check, and build to `dist`. |
| `npm run preview`        | Serve the production build locally.                                  |
| `npm test`               | Run the unit tests once.                                             |
| `npm run lint`           | Run ESLint.                                                          |
| `npm run format`         | Format the repository with Prettier.                                 |
| `npm run fetch:projects` | Refresh `src/content/projects.generated.json` from GitHub.           |
| `npm run generate:og`    | Regenerate the social card image `public/og-image.png`.              |

## Editing the content

All portfolio text lives in [`src/content/profile.ts`](src/content/profile.ts): summary,
experience, skills, hobbies and contact links, each with Spanish (`es`) and English (`en`)
versions. The 3D zones and Recruiter Mode both render from that file, so one edit updates
both. Interface strings (buttons, labels, messages) are in `src/i18n/es.json` and
`src/i18n/en.json`; every key must exist in both files (a test checks this).

Do not add a phone number anywhere; the content tests reject it.

## GitHub projects

The Projects zone shows up to six repositories from [github.com/H4P0](https://github.com/H4P0),
fetched **at build time** by `scripts/fetch-github-pinned.ts`. The browser never calls GitHub.

1. With a `GITHUB_TOKEN`, the script reads the profile's **pinned repositories** (GraphQL API).
2. Without a token, or when nothing is pinned, it uses the most recently pushed public
   repositories that are not forks or archived (REST API).
3. If GitHub cannot be reached, the existing `src/content/projects.generated.json` is kept and
   the build continues.

Empty slots show a "COMING SOON" cartridge. The generated JSON is committed, so local builds
and tests work offline.

About the token:

- Use a fine-grained personal access token with **read-only** access to public repositories
  (no extra permissions are needed to read pinned items).
- Set it only as a **build environment variable** (in Netlify: _Site configuration →
  Environment variables_, scoped to Builds). Never commit it or expose it to the browser; the
  script only sends it in the request header and never prints it.
- Locally: `GITHUB_TOKEN=... npm run fetch:projects` (bash) or
  `$env:GITHUB_TOKEN='...'; npm run fetch:projects` (PowerShell).

## Recruiter Mode

A flat, single-page HTML version of the whole profile (about, experience, skills, projects,
hobbies, contact form), in the current language:

- Open it from the HUD button, or link to it directly with `/?mode=recruiter` or
  `/#recruiter`.
- It opens automatically when the browser does not support WebGL2.

## Deploying to Netlify

`netlify.toml` already sets the build command (`npm run build`), the publish directory
(`dist`), Node 24, security headers (CSP and friends) and long-term caching for `/assets/*`.

1. In Netlify, choose _Add new site → Import an existing project_ and pick this GitHub
   repository. The settings are read from `netlify.toml`.
2. Add `GITHUB_TOKEN` as a build environment variable (optional; see above).
3. Deploy. Pushes to the production branch redeploy the site; pull requests get deploy
   previews.
4. **Contact form:** Netlify Forms detects the hidden `contact` form in `index.html` on the
   first deploy. Enable form detection if prompted (_Forms_ section), then add an email
   notification under _Forms → Form notifications_. The destination address lives only in
   Netlify, never in the page source. Spam is filtered with a honeypot field.
5. **Custom domain:** _Domain management → Add a domain_, then either point your DNS to Netlify
   (Netlify DNS) or add the records Netlify shows (an `A`/`ALIAS` record for the apex and a
   `CNAME` for `www`) at your registrar. HTTPS certificates are issued automatically once DNS
   resolves. Set the custom domain as the primary domain.

On Netlify builds, the `URL` environment variable (the primary site address) is used to make
the social card image URL absolute and to add a canonical link (see `vite.config.ts`).

## Accessibility and performance notes

- Overlay panels are focus-trapped dialogs closable with `Esc`; the HUD, go-to-zone menu and
  minimap are keyboard accessible; `prefers-reduced-motion` removes camera smoothing and
  teleports are instant.
- Pixel ratio is clamped to 2, rendering pauses while the tab is hidden, three.js ships in its
  own cached chunk, and Recruiter Mode is loaded only when opened.
