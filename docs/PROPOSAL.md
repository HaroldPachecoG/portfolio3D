# Portfolio3D — Arcade Hall Portfolio

> Project proposal for Harold Pacheco's personal 3D portfolio.
> Status: **Proposal / pre-development** · Branch: `develop`

---

## 1. Vision

A personal portfolio presented as a **classic arcade hall in 3D**, built with three.js and published on a custom domain. Visitors — primarily **technical recruiters and hiring managers** — walk through the hall with a low-poly avatar. Every zone and machine represents a part of Harold: who he is, where he has worked, what he knows, what he builds, and what he enjoys.

The goal is to be **memorable without being an obstacle**: the 3D experience showcases creativity and front-end/graphics skills, while quick-travel and a flat "Recruiter Mode" guarantee that anyone can reach the key information in seconds.

### 1.1 Goals

- Present the professional profile (Senior Fullstack, .NET & Angular, 5+ years) in a distinctive, interactive way.
- Make the essential information reachable in **≤ 2 interactions** from landing.
- Run smoothly on mid-range laptops and modern phones.
- Be bilingual (**Spanish / English**) for local and nearshore/international opportunities.
- Be easy to keep up to date: all content lives in data files, not inside 3D code.

### 1.2 Non-goals (for v1)

- Multiplayer, backend services, or user accounts.
- Real playable mini-games (may come later as polish).
- Physics engine or complex level geometry.

---

## 2. Target audience

| Audience | Needs | How the design responds |
|---|---|---|
| Technical recruiter | Fast scan of role, stack, experience, contact | Quick-travel menu, Recruiter Mode, clear panels |
| Hiring manager / tech lead | Depth: projects, architecture, code | GitHub zone with pinned repos and links |
| Mobile visitor | Works on touch, loads fast | Touch joystick, light assets, Recruiter Mode |
| Search engines / screen readers | Indexable, accessible text | Recruiter Mode is real HTML; meta + OpenGraph tags |

---

## 3. Decisions already made

| Topic | Decision |
|---|---|
| Navigation | Free walking, **third-person** camera following a low-poly avatar |
| Art style | **Low-poly cartoon**: flat colors, simple shapes, cheerful and lightweight |
| Language | **Bilingual ES/EN** with a language switcher |
| Tech base | **Plain three.js + Vite + TypeScript** (no UI framework) |
| Hobbies | Video games, music, electronics/maker, reading |
| GitHub projects | **Pinned repositories**, fetched at build time |
| Public contact | Email, LinkedIn, and a contact form. **Phone number is not published.** |

---

## 4. The arcade hall

### 4.1 Floor plan

```
 ┌────────────────────────────────────────────────────────────┐
 │  [PROJECTS]                                   [HOBBIES]     │
 │   Cartridge wall / console stations      Jukebox · couch+TV │
 │   one station per pinned repo            maker bench · books│
 │                                                             │
 │  [EXPERIENCE] "Hall of Fame"            [TECH STACK]        │
 │   5 cabinets = 5 levels                  Claw machines      │
 │   LVL 1 Axity → LVL 5 RedArbor           (capsules = techs) │
 │                                                             │
 │  [CONTACT]                               [ABOUT ME]         │
 │   "CONTINUE?" cabinet                     Prize counter +   │
 │   form · email · LinkedIn                 PLAYER 1 card     │
 │                         ▲ ENTRANCE (spawn + controls hint)  │
 └────────────────────────────────────────────────────────────┘
```

The visitor spawns at the entrance facing the **About Me** counter, with the rest of the hall visible so the layout is understood at a glance. Neon-style floor arrows and hanging signs label each zone.

### 4.2 Zones

#### About Me — Prize Counter & "PLAYER 1" card
- **Metaphor:** a character-select screen. Harold's card shows RPG-style stats:
  - Class: *Senior Fullstack Developer*
  - Specialty: *.NET & Angular*
  - Level: *5+ years*
  - Base: *Bogotá, Colombia*
  - Languages: *Spanish (native), English (B2)*
- **Content:** professional summary, education (Electronic Engineering — Universidad San Buenaventura, 2014–2022), focus areas (Clean Architecture, SOLID, automated testing, Cloud & DevOps).
- **Extras:** first-time controls hint (WASD / arrows / joystick, `E` to interact).

#### Experience — "Hall of Fame"
- **Metaphor:** a row of five arcade cabinets; each employer is a **level**, ordered chronologically. The marquee shows the company name, the screen shows "LEVEL N".

| Level | Company | Role | Period | Highlights |
|---|---|---|---|---|
| 1 | Axity | Software Developer | 2020 – 2021 | L3 support for a high-availability Angular + .NET chatbot ecosystem; production incident resolution; improved telemetry |
| 2 | THT Editorial S.A.S | Fullstack Developer | 2021 – 2023 | Built a candidate-selection engine from scratch (.NET + React); CRM integrations (Salesforce, Zoho); **30% faster** server response on legacy PHP/Angular apps |
| 3 | PRAXIS | Senior Developer | 2023 – 2024 | Microservices with .NET Core; complex Angular/React front-end modules; integrations with Microsoft Dynamics and HubSpot |
| 4 | LiliPink & Yoi | Senior .NET Developer | Jan 2025 – Jan 2026 | High-performance .NET 8 apps for retail; deployments on AWS and GCP with Docker; POS REST integrations |
| 5 | RedArbor | Senior Developer | Mar 2026 – Present | ATS/HR-CRM features (Pandapé, Catho) and high-traffic job portals (Computrabajo, Infojobs); legacy-to-modern .NET migration; pioneered AI-driven workflows (AI agents, MCP, GitHub Copilot, OpenCode) |

- The current job (Level 5) cabinet is visually highlighted ("NOW PLAYING").

#### Tech Stack — Claw Machines
- **Metaphor:** one claw machine per skill category, filled with capsules/plushies labeled with technology logos.

| Machine | Technologies |
|---|---|
| Languages & Frameworks | C#, .NET 8 / Core, .NET Framework, ASP.NET Web API, Angular (Signals/RxJS), React, PHP |
| Databases | SQL Server, MySQL, PostgreSQL, Redis |
| DevOps & Cloud | Docker, Kubernetes, Git (GitHub/Bitbucket), CI/CD pipelines, AWS, GCP |
| AI & Dev Workflows | GitHub Copilot, OpenCode, Model Context Protocol (MCP), AI agents |
| Architecture & Testing | Microservices, Clean Architecture, RESTful APIs, xUnit, NUnit, Postman, Swagger |

- **v1:** interacting opens a panel with the category's technologies.
- **Polish (later):** the claw animates and "grabs" a capsule before the panel opens.

#### Projects — Cartridge Wall
- **Metaphor:** a wall of giant game cartridges / console stations; one per **pinned GitHub repository**.
- **Content per project:** name, description, main languages, stars, link to the repository (and live demo if the repo has a homepage URL).
- **Data source:** fetched at build time (see §6.4), so the site never depends on GitHub being reachable at runtime.

#### Hobbies — Chill Corner
| Hobby | Prop | Personal content |
|---|---|---|
| Video games | A couch facing a TV with a retro console, plus a shelf of game boxes | Favorite sagas: Pokémon, The Legend of Zelda, Burnout, GTA, Guitar Hero, Halo |
| Music | A jukebox whose "record list" shows favorite artists (optionally plays a short original loop when the visitor opts in) | Daft Punk, David Guetta, Michael Jackson, Iron Maiden, Eminem, and more |
| Reading | A small bookshelf with an armchair; book spines show favorite authors | Stephen King, Mario Mendoza, Mario Benedetti, and more |
| Electronics / Maker | A workbench with an opened arcade cabinet showing circuit boards — ties to the Electronic Engineering background | Maker projects (details pending) |

Each prop opens a short, personal text panel.

Theme ideas that tie the props to the favorites, using **original low-poly art** (see IP note below):
- Video games: a small plastic guitar controller leaning on the couch (Guitar Hero), a "capsule ball" on the shelf (Pokémon), a toy racing car (Burnout).
- Music: jukebox lights pulse in sync with the hall's neon; a helmet-shaped silhouette on top of the jukebox as a nod to Daft Punk.
- Reading: a red balloon tied to the armchair as a nod to Stephen King.

> **IP note:** franchise names and artist/author names are mentioned as text only. Official logos, characters, album covers, book covers, and copyrighted music are **not** used in the scene; all props are original stylized models, and any audio is royalty-free or original.

#### Contact — "CONTINUE? INSERT COIN"
- **Metaphor:** the classic continue screen, on a cabinet next to the exit.
- **Content:** contact form, email, and LinkedIn link ([linkedin.com/in/haroldypachecog](https://www.linkedin.com/in/haroldypachecog/)), plus a GitHub link ([github.com/H4P0](https://github.com/H4P0)).
- The form uses a hosted form service (see §6.6) with anti-spam protection; no phone number is shown anywhere.

### 4.3 Interaction model

1. The visitor walks near a machine → an on-screen prompt appears: **"Press E"** (desktop) / **"Tap"** (mobile).
2. Interacting opens an **HTML overlay panel** (not 3D text): readable, translatable, accessible, and selectable.
3. Closing the panel (`Esc`, close button, or tap outside) returns control to the avatar.
4. Cabinet screens and marquees display titles using canvas textures, so the hall is informative even before interacting.

### 4.4 HUD & recruiter-friendly shortcuts

- **Go to zone** menu (quick travel / teleport) — nobody is forced to walk.
- **Minimap** with the six zones.
- **Language switcher** ES / EN (persisted).
- **Recruiter Mode** — a flat, single-page HTML version of all content. It is also the fallback when WebGL is unavailable, and the page indexed for SEO.
- **Sound toggle** (muted by default).

---

## 5. Art direction

- **Style:** low-poly cartoon, flat shading, saturated arcade palette (magenta, cyan, yellow, purple) on a dark-purple carpet with a simple space pattern.
- **Lighting:** one hemisphere light + a few point lights for "neon" accents; soft colored emissive materials on screens and signs. No expensive real-time shadows beyond a single shadow-casting light (or baked/fake blob shadows).
- **Geometry:** cabinets, counters, claw machines, and furniture built from primitives in code using a shared palette — consistent look, near-zero download size.
- **Avatar:** a CC0 animated low-poly character (e.g. Quaternius / Kenney packs) with idle, walk, and run animations for v1; replaceable later by a custom Blender avatar resembling Harold.
- **Typography:** a pixel/arcade display font for signs and titles; a clean sans-serif for panel body text (readability first).
- **Loading screen:** "INSERT COIN" with a progress bar.

---

## 6. Technical architecture

### 6.1 Stack

| Concern | Choice | Why |
|---|---|---|
| Bundler / dev server | Vite | Fast dev loop, simple static build |
| Language | TypeScript | Type-safe content model and scene code |
| 3D | three.js | Requested; industry standard for WebGL |
| Tests | Vitest | Native to Vite; tests pure logic |
| Lint / format | ESLint + Prettier | Consistency |
| Model optimization | gltf-transform (meshopt / Draco) | Small GLB downloads |

No physics engine: the floor is flat, so movement uses **AABB collision on the XZ plane** against walls and machines — simple, fast, and testable.

### 6.2 Project structure

```
Portfolio3D/
  index.html
  docs/
    PROPOSAL.md
  public/
    models/                    # compressed GLB files (avatar, optional props)
    fonts/
  scripts/
    fetch-github-pinned.ts     # build-time GitHub GraphQL → projects.generated.json
  src/
    main.ts                    # bootstrap, loading manager, main loop
    core/
      renderer.ts              # WebGLRenderer, resize, DPR clamp
      loop.ts                  # clock + update/render loop
      input.ts                 # keyboard + touch joystick → movement intent
    world/
      room.ts                  # floor, walls, ceiling, signage
      materials.ts             # shared low-poly palette
      colliders.ts             # AABB set + resolution
      zones/
        about.ts  experience.ts  skills.ts  projects.ts  hobbies.ts  contact.ts
    player/
      character.ts             # GLB + AnimationMixer (idle/walk/run)
      controller.ts            # movement + collision
      followCamera.ts          # third-person camera with smoothing
    interaction/
      proximity.ts             # interaction triggers per machine
    ui/
      hud.ts                   # language, minimap, go-to-zone, sound
      panel.ts                 # overlay panels
      recruiterMode.ts         # flat HTML version
      contactForm.ts
    i18n/
      index.ts  es.json  en.json
    content/
      profile.ts               # single source of truth (ES/EN)
      projects.generated.json  # build output of the GitHub script
```

### 6.3 Content model

All portfolio content lives in `src/content/profile.ts`, typed and bilingual. Zones read from it; Recruiter Mode renders the same data. Updating the portfolio = editing one file.

```ts
type Localized = { es: string; en: string };

interface Profile {
  name: string;
  title: Localized;
  location: Localized;
  summary: Localized[];
  education: { degree: Localized; school: string; period: string }[];
  languages: { name: Localized; level: Localized }[];
  experience: {
    company: string;
    role: Localized;
    period: { from: string; to: string | null };
    highlights: Localized[];
    stack: string[];
  }[];
  skills: { category: Localized; items: string[] }[];
  hobbies: { id: 'music' | 'games' | 'maker' | 'reading'; title: Localized; text: Localized }[];
  contact: { email: string; linkedin: string };
}
```

### 6.4 GitHub pinned repositories

- GitHub user: **[H4P0](https://github.com/H4P0)**.
- The REST API does not expose pinned repositories, so the build script uses the **GraphQL API** (`user(login: "H4P0") { pinnedItems(first: 6, types: REPOSITORY) { … } }`).
- As of 2026-11-30 the profile has **no pinned repositories**. Until some are pinned, the script falls back to the most recently updated public, non-fork repositories, and the zone shows a "COMING SOON" cartridge for empty slots.
- Requires a read-only `GITHUB_TOKEN` provided as a **build environment variable** (never committed, never shipped to the browser).
- Output: `src/content/projects.generated.json`. If the fetch fails, the build keeps the last committed JSON so the site never breaks.

### 6.5 Performance budget

| Metric | Target |
|---|---|
| Initial download (JS + models + fonts) | < ~5 MB |
| Time to interactive scene (good 4G) | < ~4 s |
| Frame rate | 60 fps desktop, ≥ 30 fps mid-range phone |
| Draw calls | Kept low via shared materials, merged geometry, `InstancedMesh` for repeated props |

Techniques: device-pixel-ratio clamp (≤ 2), compressed GLB, lazy-loading of non-critical assets, pausing rendering when the tab is hidden.

### 6.6 Hosting & deployment

**Recommended: Netlify**
- Static deploy from GitHub on every push to `main`; preview deploys for branches/PRs.
- Custom domain with automatic HTTPS.
- **Netlify Forms** for the contact form (honeypot + optional reCAPTCHA), no backend to maintain.
- `GITHUB_TOKEN` stored as a build environment variable.

### 6.7 Accessibility & SEO

- Recruiter Mode as semantic HTML (headings, lists, links) — indexable and screen-reader friendly.
- Overlay panels are focus-trapped dialogs, closable with `Esc`, keyboard navigable.
- `prefers-reduced-motion` reduces camera motion and animations.
- Meta description, OpenGraph/Twitter card image, `lang` attribute switched with the language.
- WebGL unavailable → automatic redirect to Recruiter Mode.

### 6.8 Privacy

- Phone number is **not** published.
- The contact form does not expose the destination email in the page source.
- No tracking by default; if analytics are added later, use a cookieless option.

---

## 7. Roadmap

| Phase | Scope | Outcome |
|---|---|---|
| 0. Setup | Git, Vite + TS + three.js, ESLint/Prettier, Vitest | Running empty scene |
| 1. Content & i18n | `profile.ts` from the CV in ES/EN, i18n switcher | Single source of truth for content |
| 2. Base scene | Hall, lighting, palette, signage, "INSERT COIN" loader | Explorable empty hall |
| 3. Player | Animated avatar, controller, third-person camera, AABB collisions, touch joystick | Walkable hall on desktop and mobile |
| 4. Zones & interaction | Six zones, proximity prompts, overlay panels | All content reachable in 3D |
| 5. GitHub | Build-time pinned repos script + Projects zone | Live project showcase |
| 6. HUD & accessibility | Go-to-zone, minimap, Recruiter Mode, contact form, SEO tags | Recruiter-friendly experience |
| 7. Performance & launch | Asset compression, Lighthouse pass, Netlify + custom domain | Public site |
| Later (polish) | Claw machine animation, jukebox audio, custom Harold avatar, mini-games | Extra delight |

---

## 8. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Free walking slows recruiters down | Go-to-zone menu + Recruiter Mode always one click away |
| Poor performance on low-end devices | Low-poly code-built geometry, budget in §6.5, automatic fallback |
| Content goes stale | One typed content file; projects refreshed on every build |
| GitHub API failure during build | Keep last generated JSON as fallback |
| Form spam | Hosted form service with honeypot / reCAPTCHA |
| Mobile controls feel awkward | Touch joystick + tap-to-interact; quick travel on mobile |

---

## 9. Open inputs needed from Harold

- [x] GitHub username: `H4P0`.
- [ ] Pin the repositories to showcase on the GitHub profile (currently none pinned).
- [x] LinkedIn profile URL: `https://www.linkedin.com/in/haroldypachecog/`.
- [ ] Custom domain name — **deferred**; development and Netlify previews proceed without it.
- [x] Favorite game sagas, music artists, and authors.
- [ ] Maker / electronics project details for the workbench panel.
- [ ] Review of the English translation of the content.
- [ ] Optional: photo or references for a future custom avatar.

---

## 10. Verification plan

- `npm run dev`: walk the hall with keyboard and touch joystick (DevTools mobile emulation); visit all six zones, open every panel, switch ES/EN, use go-to-zone and Recruiter Mode.
- `npm test` (Vitest): AABB collision resolution, i18n key parity between ES and EN, content schema validation, GitHub response transformation.
- `npm run build && npm run preview` + Lighthouse (performance, accessibility, SEO) on desktop and mobile.
- Netlify deploy preview: test contact-form submission and HTTPS on the custom domain.
