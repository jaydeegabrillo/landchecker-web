# Routing, Tailwind and Favicon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Routes for `/` (home placeholder), `/login` (stub) and "Page not found", styled with Tailwind using the Landchecker brand colours, and the website's favicon in the browser tab.

**Architecture:** `<BrowserRouter>` wraps `App` in `main.tsx`; `App` holds the route table; three page components in `src/pages/` share one placeholder frame, `PageShell`. Tailwind v4 runs through its Vite plugin, with the theme written in `src/index.css`. The favicons are static files in `public/`, linked from `index.html`. No server changes.

**Tech Stack:** React Router 8 (declarative mode), Tailwind CSS 4 with `@tailwindcss/vite`, React 19, Vite 8, Vitest + React Testing Library, Docker.

**Spec:** `docs/superpowers/specs/2026-12-05-routing-tailwind-favicon-design.md`

All commands run in Git Bash from the repo root (`landchecker-web/`). **Every npm script runs in the container** (`docker compose run --rm -T web npm run <script>`): packages are installed through the container, so they land in its `node_modules` volume, not on the host. Do not run `npm install` on the host.

## Global Constraints

- `/` shows the home placeholder; `/login` shows a stub with the heading "Log in"; any other URL shows "Page not found" with a link home. `/` does not redirect to `/login`.
- Links change pages without a full reload; loading or refreshing any URL directly works in development and in the production image.
- Exactly three new dependencies: `react-router` (runtime), `tailwindcss` and `@tailwindcss/vite` (development). No Tailwind Prettier plugin, no component library.
- React Router in declarative mode only (`<BrowserRouter>`, `<Routes>`): no loaders, actions or data APIs.
- Tailwind v4 through the Vite plugin, theme written in CSS; no `tailwind.config.js`, no PostCSS config.
- Theme colours: ink `#231f23`, page `#f7f6f5`, brand `#ff5e38`, brand text `#c8421f`.
- Favicon: the website's orange mark as 32px and 48px PNGs and the 180px Apple touch icon, in `public/`, linked from `index.html`; the same icon for light and dark browser themes.
- The lockfile keeps the `linux` `musl` entries for x64 and arm64, including Tailwind's native packages.
- Tests check roles and text, never class names.
- No changes to `landchecker-api`, nginx or deployment. Out of scope: the real home page, the real login form, dark mode, a navigation bar.

## Review Focus

1. URL variants: `/login/` (trailing slash) shows the login stub; `/login/extra` and deep unknown paths such as `/a/b/c` show "Page not found". (Task 1)
2. A deep unknown path in the production image (`/a/b/c`) still loads the CSS and JavaScript, so the not-found page renders styled. (Task 3)
3. After installing Tailwind, the lockfile still has `linux` `musl` x64 and arm64 entries for its native packages, so the Docker images build. (Task 2)
4. The favicon URLs answer with PNG images, not with `index.html`, in development and production. (Tasks 2 and 3)
5. Clicking a link changes page without a full reload, and refreshing `/login` in development and production still shows the login stub. (Task 3)

## Plan calls beyond the spec

- npm scripts run in the container, and the host's `node_modules` is not updated (see above). The README gains one line: run `npm ci` on the host if your editor needs type information, which reads the lockfile and never rewrites it.
- Pages live in `src/pages/`: `HomePage.tsx`, `LoginPage.tsx`, `NotFoundPage.tsx`, sharing `PageShell.tsx`, so the placeholder styling sits in one place. The login change later replaces what `LoginPage.tsx` renders.
- Link labels: "Log in" (home to `/login`) and "Home" (login stub and not-found page to `/`).
- The brand orange appears as a 4px top border on the placeholder frame, so all four theme colours are in use (Tailwind v4 only outputs the theme values a page actually uses).
- React Router's default matching is kept (case-insensitive, trailing slash allowed).
- Browser checks use throwaway scripts in a scratch directory outside the repo (`puppeteer-core` driving the host's Chrome). The login plan reuses them.

## File Structure

| File | Responsibility |
|---|---|
| `src/main.tsx` | Mounts `App` inside `<BrowserRouter>` |
| `src/App.tsx` | The route table |
| `src/App.test.tsx` | Route and navigation tests |
| `src/pages/PageShell.tsx` | Placeholder frame shared by the three pages |
| `src/pages/HomePage.tsx`, `LoginPage.tsx`, `NotFoundPage.tsx` | The three placeholder pages |
| `src/index.css` | Tailwind import, brand theme, page base colours |
| `vite.config.ts` | Adds the Tailwind plugin |
| `public/favicon-32x32.png`, `favicon-48x48.png`, `apple-touch-icon.png` | Favicons from the website |
| `index.html` | Favicon links |
| `README.md` | Pages, styling, install note |

---

### Task 1: Routes and placeholder pages

**Files:**
- Create: `src/pages/PageShell.tsx`, `src/pages/HomePage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NotFoundPage.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/main.tsx`, `package.json`, `package-lock.json`

**Interfaces:**
- Produces:
  - `src/App.tsx`: default `App()` returning `<Routes>` with `/` to `HomePage`, `/login` to `LoginPage`, `*` to `NotFoundPage`. `App` contains no router of its own.
  - `src/main.tsx`: renders `<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>`.
  - `src/pages/PageShell.tsx`: default `PageShell({ children }: { children: React.ReactNode })`, rendering a `<main>` around the children. Unstyled in this task; Task 2 styles it.
  - `HomePage`: `h1` "Landchecker", a paragraph "API: " with `<code>{apiUrl}</code>`, and `<Link to="/login">Log in</Link>`.
  - `LoginPage`: `h1` "Log in" and `<Link to="/">Home</Link>`.
  - `NotFoundPage`: `h1` "Page not found" and `<Link to="/">Home</Link>`.
  - All imports from `react-router` (`BrowserRouter`, `Routes`, `Route`, `Link`, and `MemoryRouter` in tests).

- [ ] **Step 1: Install React Router through the container**

Run: `for p in linux-x64-musl linux-arm64-musl; do echo "$p $(grep -c $p package-lock.json)"; done` and note the counts (baseline).
Run: `docker compose run --rm -T web npm install react-router@^8.5.3`
Expected: exit 0; `package.json` `dependencies` lists `react-router`; the two counts are not lower than the baseline; `git status --short` shows only `package.json` and `package-lock.json`.

- [ ] **Step 2: Write the failing tests**

Replace `src/App.test.tsx` with:

```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { apiUrl } from './config'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('routes', () => {
  it('/ shows the home page with the API address and a Log in link', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Landchecker' })).toBeInTheDocument()
    expect(screen.getByText(apiUrl)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
  })
  it('/login shows the login stub with a link home', () => {
    renderAt('/login')
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
  })
  it('/login/ with a trailing slash also shows the login stub', () => {
    renderAt('/login/')
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
  it.each(['/nope', '/login/extra', '/a/b/c'])(
    '%s shows Page not found with a link home',
    (path) => {
      renderAt(path)
      expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    },
  )
})

describe('navigation', () => {
  it('Log in on the home page opens the login stub, and Home goes back', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'Log in' }))
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    expect(screen.getByRole('heading', { name: 'Landchecker' })).toBeInTheDocument()
  })
  it('Home on the not-found page opens the home page', () => {
    renderAt('/nope')
    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    expect(screen.getByRole('heading', { name: 'Landchecker' })).toBeInTheDocument()
  })
})

describe('App', () => {
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderAt('/')
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `docker compose run --rm -T web npm run test`
Expected: FAIL. The home test cannot find a "Log in" link, and the `/login`, `/login/`, not-found and navigation tests fail because every URL still shows the starter page. The network-request test passes.

- [ ] **Step 4: Implement `PageShell` and the three pages**

As in the Interfaces block. `HomePage` takes `apiUrl` from `src/config.ts`. No state, no effects.

- [ ] **Step 5: Implement the route table and the router**

`App` returns the `<Routes>` described above. `main.tsx` wraps `App` in `<BrowserRouter>` inside the existing `<StrictMode>`.

- [ ] **Step 6: Run everything in the container**

Run: `for s in lint format:check test build; do docker compose run --rm -T web npm run $s || break; done`
Expected: all exit 0; Vitest reports 2 files and 14 tests passed (9 app, 5 config). If `format:check` fails, run `docker compose run --rm -T web npm run format` and re-check.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add routes for home, login stub and not found"
```

---

### Task 2: Tailwind, brand theme, placeholder styling, favicon

**Files:**
- Create: `public/favicon-32x32.png`, `public/favicon-48x48.png`, `public/apple-touch-icon.png`
- Modify: `vite.config.ts`, `src/index.css`, `src/pages/PageShell.tsx`, `src/pages/HomePage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NotFoundPage.tsx`, `index.html`, `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: Task 1's pages and `PageShell`.
- Produces: theme utilities for all later designs: `bg-page`, `text-ink`, `bg-brand`/`border-brand`, `text-brand-text` (and the other colour utilities Tailwind derives from the four theme colours).

- [ ] **Step 1: Install Tailwind through the container and check the lockfile**

Run: `docker compose run --rm -T web npm install -D tailwindcss@^4.3.5 @tailwindcss/vite@^4.3.5`
Run: `grep -c "oxide-linux-x64-musl" package-lock.json; grep -c "oxide-linux-arm64-musl" package-lock.json; for p in linux-x64-musl linux-arm64-musl; do echo "$p $(grep -c $p package-lock.json)"; done`
Expected: exit 0; the two oxide counts are at least 1; the overall musl counts are above Task 1's baseline. If an oxide count is 0, regenerate the lockfile from a clean state (`rm -rf node_modules package-lock.json && npm install` on the host, then `docker compose down -v`) and repeat the check.

- [ ] **Step 2: Wire up Tailwind and the theme**

In `vite.config.ts`, add `tailwindcss()` from `@tailwindcss/vite` to `plugins`, after `react()`. Replace `src/index.css` with:

```css
@import 'tailwindcss';

@theme {
  --color-ink: #231f23;
  --color-page: #f7f6f5;
  --color-brand: #ff5e38;
  --color-brand-text: #c8421f;
}

@layer base {
  body {
    @apply bg-page text-ink;
  }
}
```

- [ ] **Step 3: Style the placeholder frame and links**

`PageShell`'s `<main>`: at least full viewport height, a 4px `border-brand` top border, a centred column about 40rem wide with comfortable padding (smaller padding at phone widths), and a large bold `h1` style for its pages. Links on the three pages: `text-brand-text`, underlined, with a clearly visible keyboard focus outline. Exact classes are the builder's call. Tests stay unchanged.

- [ ] **Step 4: Add the favicons**

Copy from `C:/Users/jayde/AppData/Local/Temp/claude/s/431861831942/scratchpad/lc-site/`: `fav-32.png` to `public/favicon-32x32.png`, `fav-48.png` to `public/favicon-48x48.png`, `apple-180.png` to `public/apple-touch-icon.png`. If those files are gone, download them again from the `<link rel="icon" sizes="32x32">`, `<link rel="icon" sizes="48x48">` and `<link rel="apple-touch-icon">` URLs in the `<head>` of https://landchecker.com.au/.
Run: `file public/*.png`
Expected: `PNG image data` at 180 x 180, 32 x 32 and 48 x 48.
Add to the `<head>` of `index.html`:

```html
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
```

- [ ] **Step 5: Run everything and check the build output**

Run: `for s in lint format:check test build; do docker compose run --rm -T web npm run $s || break; done`
Expected: all exit 0; 14 tests passed.
Run: `cat dist/assets/*.css | grep -oiE '#(231f23|f7f6f5|ff5e38|c8421f)' | tr 'A-F' 'a-f' | sort -u; ls dist/*.png`
Expected: the four colours, and the three favicon files at the root of `dist/`.

- [ ] **Step 6: Check the dev server serves the favicons**

Run: `docker compose up -d && docker compose restart web`, wait for http://localhost:5173/ as before, then for each of `favicon-32x32.png`, `favicon-48x48.png`, `apple-touch-icon.png`: `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' http://localhost:5173/<file>`
Expected: `200 image/png` for all three.
Run: `curl -s http://localhost:5173/ | grep -c 'rel="icon"'; curl -s http://localhost:5173/ | grep -c 'rel="apple-touch-icon"'`
Expected: `2`, then `1`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Tailwind with brand theme, style placeholders, add favicon"
```

---

### Task 3: Browser checks, production image, README, final verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: everything above. Produces the throwaway `shot.mjs` and `nav-check.mjs` that the login plan reuses.

- [ ] **Step 1: Set up the throwaway checkers (outside the repo)**

In a scratch directory (not in the repo): `npm init -y && npm install puppeteer-core`. Both scripts launch `C:\Program Files\Google\Chrome\Application\chrome.exe` headless.
- `shot.mjs url width height output [fullPage]`: sets that viewport, opens the URL, waits for the network to go idle, saves a PNG, and prints one JSON line: `overflowX` (`document.documentElement.scrollWidth > window.innerWidth`), `bodyBackground` (computed `background-color` of `body`), `h1` (text of the first `h1`).
- `nav-check.mjs baseUrl`: opens `${baseUrl}/`, sets `window.__sameDocument = true`, clicks the "Log in" link, waits for an `h1` reading "Log in", then reloads the page; prints one JSON line: `path` (`location.pathname` after the click), `sameDocument` (whether `window.__sameDocument` survived the click), `h1AfterReload`.

- [ ] **Step 2: Check the dev server in a real browser**

With the dev container running, run `shot.mjs` for `/`, `/login` and `/nope` at `1280 800` and at `360 740`.
Expected: `overflowX` `false` everywhere; `bodyBackground` `rgb(247, 246, 245)`; `h1` "Landchecker", "Log in" and "Page not found" respectively. Open the PNGs with the Read tool and confirm: light page, dark text, an orange line along the top, dark-orange underlined links, nothing clipped at 360px.
Run: `node nav-check.mjs http://localhost:5173`
Expected: `path` `/login`, `sameDocument` `true`, `h1AfterReload` "Log in".

- [ ] **Step 3: Check the production image**

Run: `docker build --target prod -t landchecker-web:prod . && docker run -d --rm -p 8080:80 --name landchecker-web-prod landchecker-web:prod`
Run `shot.mjs` for `http://localhost:8080/`, `/login` and `/a/b/c` at `1280 800`.
Expected: `h1` "Landchecker", "Log in", "Page not found"; `bodyBackground` `rgb(247, 246, 245)` for all three (on `/a/b/c` this proves the CSS loaded from a nested path).
Run: `node nav-check.mjs http://localhost:8080`
Expected: as in Step 2.
Run: `curl -s -o /dev/null -w '%{http_code} %{content_type}\n'` for the three favicon URLs on port 8080, and for `http://localhost:8080/assets/missing.css`.
Expected: `200 image/png` three times, then `404`.
Run (with `MSYS_NO_PATHCONV=1`): `docker run --rm --entrypoint sh landchecker-web:prod -c 'cat /usr/share/nginx/html/assets/*.css' | grep -oiE '#(231f23|f7f6f5|ff5e38|c8421f)' | tr 'A-F' 'a-f' | sort -u`
Expected: the four colours. Then `docker stop landchecker-web-prod`.

- [ ] **Step 4: Update the README**

- Replace "Right now this repo holds the development environment and a starter page. Features come later." with a sentence naming the pages: `/` (home placeholder), `/login` (login, still a stub) and a "Page not found" page for any other URL.
- In the tooling line, add that styling uses Tailwind CSS (brand colours in `src/index.css`) and routing uses React Router.
- In "Adding or updating dependencies", add: install packages through the container as shown, not with npm on the host, so the lockfile keeps the Linux packages the Docker images need; if your editor needs type information on the host, run `npm ci` there (it installs from the lockfile and never rewrites it).
Run: `docker compose run --rm -T web npx prettier --check README.md`
Expected: passes (run `--write` if not).

- [ ] **Step 5: Run the spec's "Done means" from a clean state**

Run: `docker compose down -v && docker compose up --build -d`, wait for the server, then `for s in lint format:check test build; do docker compose run --rm -T web npm run $s || break; done`
Expected: all exit 0; 14 tests passed.
Run: `node nav-check.mjs http://localhost:5173` and `node shot.mjs http://localhost:5173/ 360 740 final-phone.png`
Expected: as in Step 2. Leave the dev server running so the owner can look at it.

- [ ] **Step 6: Confirm the tree is clean and commit**

Run: `git status --short`
Expected: only `README.md` modified; nothing from the scratch directory, no `dist/`, no `.env`.

```bash
git add README.md
git commit -m "docs: describe pages, Tailwind and install note in README"
```
