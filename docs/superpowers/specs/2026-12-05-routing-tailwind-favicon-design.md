# landchecker-web: routing, Tailwind and favicon (design)

Date: 2026-12-05
Status: approved (2026-12-05)
Size: small change (route table, two placeholder pages, styling foundation)

## Intent and why

The app has one view and no URLs: every address shows the same unstyled page.
The owner wants three things, in this order of importance:

1. Routes first, so each page gets its own address. The login page lives at
   `/login`, and `/` is reserved for the homepage. The homepage does not exist
   yet, and neither do the pages to come (search, listings, watchlist), but each
   will need its own URL.
2. Tailwind CSS as the way the designs are built.
3. The Landchecker favicon from landchecker.com.au on the site.

Doing all three now means the placeholder pages already look on-brand, and every
later page, starting with the login page, builds on the same foundation.

## Goals

- `/` shows the home page. For now that is a placeholder.
- `/login` shows the login page. For now that is a stub with a "Log in" heading;
  the login change builds it out.
- Any other URL shows a small "Page not found" page with a link home.
- Moving between pages with links happens in the browser, with no full page
  reload.
- Loading or refreshing any URL directly works, in development and in the
  production image.
- Tailwind CSS is set up and used to style the placeholder pages.
- The brand colours are named in the Tailwind theme: ink `#231f23`, page
  `#f7f6f5`, brand orange `#ff5e38`, and brand text `#c8421f` (a darker orange
  that is readable as text on white).
- The browser tab shows the Landchecker favicon, in development and in the
  production image.

## Non-goals

- The real homepage and the real login form.
- Protected routes, redirects after login, nested layouts, a navigation bar.
- Loading data for pages, lazy loading, scroll restoration.
- Dark mode, a component library, Tailwind add-ons such as a class-sorting
  Prettier plugin.
- Changes to `landchecker-api`, nginx or deployment.

## Anti-goals

- Routes that work when clicked but break on refresh or on a direct load.
- Dead links: every link on the placeholder pages goes somewhere that exists.
- Routing features the app does not use yet (loaders, actions, data fetching).
- Tests that break whenever a style class changes: tests check roles and text,
  not class names.
- A favicon address that answers with the app's `index.html` instead of the
  image.

## Constraints

- Three new dependencies: `react-router` (runtime), and `tailwindcss` with
  `@tailwindcss/vite` (development). The original setup spec held these back
  until a feature needed them; this is that feature. React Router must support
  the React version in use; the Tailwind Vite plugin supports Vite 8.
- Tailwind ships native binaries per platform. The lockfile must keep the
  `linux` `musl` entries for both x64 and arm64, or `npm ci` fails inside the
  Docker images. Install the packages through the container (the README's
  procedure) or from a clean state, then check the lockfile; do not assume.
- The dev server and the production nginx config already return `index.html`
  for any path, so no server change is needed for routing. This must be
  verified, not assumed.
- The favicon files are Landchecker's artwork, copied from their website at the
  owner's request: the orange mark as 32px and 48px PNGs and the 180px Apple
  touch icon.
- Builds on the existing setup (Vite, React, TypeScript, Vitest, Docker).
  Everything keeps running in Docker, including the production image.

## Approaches considered

Routing:

| | Description | Trade-off |
|---|---|---|
| **A (chosen)** | React Router, plain `<BrowserRouter>` and `<Routes>` | Smallest setup; fits an app that does not load data yet |
| B | React Router data router (`createBrowserRouter`) | Built for loaders and actions, which this app does not have yet |
| C | A hand-written router | No dependency, but rebuilds links, history and redirects for no gain |

Tailwind setup:

| | Description | Trade-off |
|---|---|---|
| **A (chosen)** | Tailwind v4 with the `@tailwindcss/vite` plugin; theme written in CSS | No config files, current version, supports Vite 8 |
| B | Tailwind v3 with PostCSS and `tailwind.config.js` | Older; two extra config files for no benefit |

## Decisions

Decided with the owner:
- Routes come first, before the login page.
- `/login` is the login page, and `/` is reserved for the homepage (so `/` does
  not redirect to `/login`).
- Tailwind CSS is used for the designs.
- The favicon comes from landchecker.com.au.

My calls (not yet agreed, owner can overrule):
- Routing option A, using React Router's single `react-router` package.
- The home page placeholder is the current starter page (the "Landchecker"
  heading and the API address) plus a "Log in" link to `/login`, so the routes
  can be tried by clicking.
- The login stub shows the heading "Log in" and a link back home. The login
  change replaces its contents.
- The not-found page says "Page not found" and links home. The server still
  answers such URLs with the app shell (status 200), because the app is a
  single-page app; the page itself is what tells the visitor.
- The router is set up in `main.tsx`, around `App`; `App` holds the route
  table. Tests render `App` inside an in-memory router set to each URL.
- Tailwind setup option A: the plugin goes in `vite.config.ts`, and
  `src/index.css` becomes `@import "tailwindcss"` plus a theme block holding the
  four brand colours above. The old hand-written rules in `src/index.css` are
  removed; Tailwind's own base styles replace them.
- The colours come from the website's own CSS variables (dark `#231f23`, light
  page `#f7f6f5`, accent `#ff5e38`). `#c8421f` is my darker orange for text,
  about 4.9:1 contrast on white, because the brand orange itself is only about
  3:1.
- The placeholder pages get a minimal on-brand style: page background `page`,
  text `ink`, links in `brand text`. They are not the real designs.
- The favicon files are saved in `public/` as `favicon-32x32.png`,
  `favicon-48x48.png` and `apple-touch-icon.png`, and linked from `index.html`.
  The website uses the same icon for light and dark browser themes, so this does
  too.
- The approved login design and draft plan need amending after this change.
  `LoginPage` becomes the `/login` route; "no router" and "plain CSS, no
  framework" are dropped from its constraints; the favicon leaves its
  non-goals; the starter page becomes the home rather than being replaced. That
  amendment is not part of this change.

## Done means

- `docker compose up` serves http://localhost:5173/ as the home page,
  `/login` as the login stub, and an unknown URL such as `/nope` as "Page not
  found". Clicking the links moves between them without a full reload, and
  refreshing on `/login` still shows the login stub.
- In a browser at 1280px and 360px wide, the pages show the light page
  background and dark text from the theme, with no horizontal scrolling.
- The three favicon files are served as images (status 200, content type
  `image/png`) and `index.html` links them, in development and production.
- The production image (`docker build --target prod`) behaves the same for the
  three URLs, including a direct load, and its CSS contains the theme colours.
- The lockfile has the `linux` `musl` entries for x64 and arm64 for the
  Tailwind native packages.
- Tests cover each of the three URLs and the links between them.
- `npm run lint`, `format:check`, `test` and `build` pass inside the container.

## Left to the builder

The exact versions, file layout inside `src/`, the exact Tailwind classes on the
placeholder pages, and the wording of small labels.
