# Project conventions

## Stack

- Astro 7 with the Node adapter (`output: "server"`, standalone mode), TypeScript, React 19 for interactive islands, Prisma with SQLite.
- Source lives in `src/` (Astro's default `srcDir`): `pages/` (file-based routes, endpoints and the feed), `layouts/`, `components/` (React and Astro, CSS modules alongside), `actions/` (Astro Actions), `middleware.ts`, `lib/` (framework-agnostic helpers), `styles/`.
- `@/` is an alias for `src/` (set in `tsconfig.json`; Astro, Vite, ESLint and `tsx` all pick it up).
- The React Compiler runs over `.tsx` files in the Vite build via `@rolldown/plugin-babel` in `astro.config.mjs`.
- Read the Astro docs for the installed version (https://docs.astro.build) rather than relying on memory: Astro 7 changes details such as the React integration options.

## Rendering and islands

- Public pages are server-rendered Astro pages. React components used on them are rendered to static HTML only, with no `client:*` directive.
- Do not add React islands (`client:*`) to public pages. Astro emits a `<style>` tag for each island that the HTML validator (see below) rejects. Use a custom element with a small script instead, as `src/lib/reading-time-element.ts` and the Piko page do.
- React islands are fine in the admin area, which is not validated and not crawled (`MastheadIsland`, `EditorIsland`, `DangerZone`, `PublishForm`).
- Pass the current pathname down as a prop (`SiteTemplate` takes `pathname`); do not reach for a router hook.
- Cross-document view transitions are opted in per page by `BaseLayout` (`viewTransitions`, on by default). The admin layouts turn them off, because forms and reloads interrupt transitions and log errors.

## Admin, actions and auth

- Admin routes live in `src/pages/admin`. `src/middleware.ts` redirects unauthenticated requests to `/admin/login` and applies `Cache-Control: private, no-store`.
- Mutations are Astro Actions in `src/actions/index.ts`, called from React islands with `actions.*` or posted as plain HTML forms. `security.checkOrigin` is off in `astro.config.mjs`; the middleware does a strict `Origin` check on every non-safe method instead (`src/lib/request-origin.ts`). It compares against the origin of `PUBLIC_APP_URL`, so that variable must equal the exact public origin (scheme, host and port) or every POST is rejected with a 403.
- Actions are not under `/admin`, so each action must check the session itself with `requireAdmin(context)` or `getSessionUser(cookies)`. The `src/lib` data helpers (`posts.ts`, `assets.ts`, `post-form-actions.ts`, ...) do not check sessions; their callers do.
- Session cookies and tokens live in `src/lib/admin-session.ts` (framework-agnostic) and `src/lib/session.ts` (the `AstroCookies` helpers).
- There is no cache to invalidate after a mutation: pages read the database on each request and set their own `Cache-Control` headers.

## Design system (Piko)

- Piko lives in `src/styles/globals.css`: CSS variables plus `piko-*` utility classes, no Tailwind. Components use CSS modules; page-level modules are in `src/styles/pages/`.
- Spacing (padding, margin, gap) must come from Piko tokens, never raw `rem`/`px`: `--piko-unit` and its variants (`-half`, `-quarter`, `-double`, `-triple`, `-quad`), `--piko-space-panel-padding`, `--piko-gap-*`.
- Colours: use the semantic tokens (`--piko-color-background`, `--piko-color-background-secondary`, `--piko-color-text`, …). They use `light-dark()`, so dark mode comes for free.
- Check the existing utilities before writing CSS: `piko-card`, `piko-vstack--*`, `piko-hstack--*`, `piko-prose`, `piko-t-*`. Piko's reset already zeroes `ol`/`ul` margin and padding and removes list markers.
- Piko is in a cascade layer, so unlayered module CSS overrides it.
- Visual effects should be CSS-only (e.g. scroll-driven animations), not JavaScript.

## Building and checks

- Before committing: `npm run format:check`, `npm run lint`, `npm run typecheck` (`astro check`), `npm test`, `npm run build` (Prettier uses tabs). Hooks: pre-commit runs `lint-staged`; pre-push runs typecheck, lint and `npm test`. CI runs all five on pull requests, plus a `pages` job that builds against a seeded database, starts the server and validates every crawled page's HTML.
- `npm run build` writes the server to `dist/server/entry.mjs` and static assets to `dist/client`. `npm start` runs it; it reads `HOST` and `PORT` from the environment.
- Pages that read Prisma are never prerendered (`output: "server"`), so the CI build does not need a real database. `DATABASE_PATH` only has to be set.
- Run the unit tests with `npm test`, and the page crawl with `npm run test:pages` against a running server (`BASE_URL`, default `http://localhost:3000`).

## Running locally

- The app runs in Docker, never directly on the host. From a fresh checkout: `cp .env.example .env.local`, then `docker compose up --build`. The app is at http://localhost:3000 and nginx at http://localhost. Do not run `npm run dev` on the host: the container has Linux builds of native modules such as `better-sqlite3`, plus the nginx proxy and the uploads volume.
- Run npm scripts inside the container, e.g. `docker compose exec node npm run db:push`.
- `docker compose exec node npm test` runs the unit tests. `docker compose exec node npm run test:pages` crawls the running dev server and validates each page's HTML with html-validate; `node --import tsx scripts/seed-validation-fixtures.ts` adds the kitchen-sink post it expects.
- For design changes, check the homepage, `/posts` and a post page in light and dark mode, and at a narrow (stacked, below 56rem) width.
