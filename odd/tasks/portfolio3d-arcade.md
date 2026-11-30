# Feature: portfolio3d-arcade

Locator: `odd/tasks/portfolio3d-arcade.md` · Branch: `feature/arcade-hall-v1` (from `develop`)
Engram mirror: `odd/portfolio3d-arcade/tasks` — **pending** (Engram tools unavailable in this session)

## Objective

Build v1 of the 3D arcade-hall portfolio described in `docs/PROPOSAL.md`: plain three.js + Vite + TypeScript, low-poly, third-person free walking, six zones, bilingual ES/EN, recruiter-friendly shortcuts, deployable to Netlify.

## Constraints

- Content source of truth: `src/content/profile.ts` (data from the CV). Phone number never published.
- No franchise/artist logos or copyrighted media; original code-built props only.
- Avatar v1 is procedural (code-built low-poly), no external downloads → no asset licensing risk.
- No physics engine: AABB collision on XZ plane.
- `GITHUB_TOKEN` only as build env var; never committed or shipped.
- Generated artifacts (code, UI copy keys, tests, docs) in English; UI copy in ES and EN.

## Delivery

- Forecast: ~2,500–3,500 authored lines → exceeds ~400 budget. Strategy: `ask-on-risk`; chain strategy (`stacked-to-main` vs `feature-branch-chain`) **pending user decision** before any PR. Work-unit commits stay on this branch.
- RDD: off (global) → ordinary checks only.

## Tasks

Route per task recorded below. Test runner: Vitest (from T0).

- [x] **T0 Setup** — Vite + TS + three, ESLint/Prettier, Vitest, `.gitignore`, empty scene renders. Route: delegated (multi-file writer).
- [x] **T1 Content & i18n** — `profile.ts` (ES/EN), i18n module with persisted switcher; tests: ES/EN key parity, content schema. Route: delegated.
- [x] **T2 Base scene** — hall, palette, lighting, signage, "INSERT COIN" loader. Route: delegated.
- [x] **T3 Player** — procedural avatar + walk animation, controller, follow camera, AABB collisions, touch joystick; tests: collision resolution, input mapping. Route: delegated.
- [x] **T4 Zones & interaction** — six zones, proximity prompts, accessible overlay panels. Route: delegated.
- [ ] **T5 GitHub projects** — build script (GraphQL pinned → fallback recent public non-fork repos → keep last JSON), Projects zone, "COMING SOON" slots; tests: response transform. Route: delegated.
- [ ] **T6 HUD & accessibility** — go-to-zone, minimap, language + sound toggles, Recruiter Mode, Netlify contact form, SEO/OG meta, reduced motion, WebGL fallback. Route: delegated.
- [ ] **T7 Performance & deploy config** — DPR clamp, pause on hidden tab, `netlify.toml`, README, build + preview check. Route: delegated.

## Acceptance criteria

- `npm run build`, `npm test`, `npm run lint` pass.
- Walkable hall (keyboard + touch), all six zones open their panels, ES/EN switch, go-to-zone, Recruiter Mode with all content.

## Progress / evidence

(per task: commit hash, checks observed)

- **T0** — `8f62190` chore: scaffold vite three.js typescript project. three 0.187, Vite 8.4, Vitest 5.1, TypeScript 6.0, ESLint 10 + typescript-eslint 8. Checks: `npm run lint` clean; `npm test` 1 file / 6 tests passed (DPR and frame-delta clamps); `npm run build` OK.
- **T1** — `34ad22c` feat: add bilingual content model and i18n. Test-first: `tests/i18n.test.ts` + `tests/profile.test.ts` written first; RED observed (2 files failed, modules missing). GREEN: `npm run lint` clean; `npm test` 3 files / 27 tests passed; `npm run build` OK. Accepted deviation: `Profile` adds `contact.github`, `hobbies[].favorites`, `specialty`, `experienceLevel`, `focus`.
- **T2** — `1dbbe86` feat: build arcade hall base scene and loader. Added `src/world/{layout,materials,room,lighting,signage}.ts`, `src/ui/loader.ts`, `src/style.css`; tests `layout.test.ts`, `scene-helpers.test.ts`. Checks: `npm run lint` clean; `npm test` 5 files / 41 tests passed; `npm run build` OK (JS 547 kB / 137 kB gzip). Not checked: visual render in a browser (no browser run in this session).
- **T3** — `cdd2402` feat: add third-person player with collisions and touch controls. Added `src/core/input.ts` (WASD/arrows, Shift run, E interact, touch joystick on coarse pointers), `src/world/colliders.ts` (circle-vs-AABB push-out, sub-steps of at most r/2, hall walls from `wallSpecs()` plus a doorway barrier), `src/player/{character,controller,followCamera}.ts`; spawn faces the About zone. Test-first: `tests/{input,colliders,player}.test.ts` written first; RED observed (3 files failed, modules missing). GREEN: `npm run lint` clean; `npm test` 8 files / 80 tests passed; `npm run build` OK. One test adjusted after GREEN (free movement compared with `toBeCloseTo`, float accumulation across sub-steps). Size: ~1,100 added lines (over the ~400 advisory heuristic; mostly tests and the procedural avatar).
- **T4** — `c4bbb9e` feat: add arcade zones with interactive panels. Added `src/world/zones/{frame,cabinet,about,experience,skills,projects,hobbies,contact,index}.ts`, `src/interaction/proximity.ts`, `src/ui/{panel,dom}.ts`, `src/content/format.ts`, panel/prompt styles, `arcade.*`/`panel.*` strings in ES and EN. Test-first: `tests/interaction.test.ts` (selection, period formatting, zone frame transforms) written first; RED observed (module missing). `tests/zones.test.ts` (builds all zones with a stubbed `document`: unique ids, colliders inside zone footprints, spawn/aisle clear, every interaction point reachable) was written after the implementation and passed on first run, so no RED for it. GREEN: `npm run lint` clean; `npm test` 10 files / 97 tests passed; `npm run build` OK (JS 592 kB / 154 kB gzip). Size: ~2,080 added lines (over the advisory heuristic; six zones plus panel and tests).
  - Accepted deviations: `Interactable` adds an optional `detail(ctx)` for the prompt suffix (company, category, hobby, project name); prop meshes are merged per material per zone, and `InstancedMesh` is used for capsules, prizes, books and cartridges; added palette keys `skin`, `hair`, `denim`, `wood`, `white`, `red`, `green` and a shared `instanceTintMaterial`. The Projects zone exposes `setProjects(cards)` with a provisional `ProjectCard` shape for T5.
  - Not checked: visual render, panel focus trap and keyboard/touch behavior in a real browser (no browser run in this session). The "Press Start 2P" display font is referenced but not loaded yet (falls back to Courier New); pick self-hosting in T6/T7.
- Note: `.prettierignore` excludes `docs`, `odd`, `.atl`. During T0 a repo-wide `prettier --write` reformatted Markdown; `docs/PROPOSAL.md` was restored with git, `odd/` only gained blank lines after headings, and the untracked `.atl/skill-registry.md` was rewritten by Prettier (file timestamp changed; Markdown formatting only) and cannot be restored from git.

## Next step

T5 GitHub projects (feed the Projects zone through `setProjects`). Before that, a browser walkthrough of T3/T4 is recommended.
