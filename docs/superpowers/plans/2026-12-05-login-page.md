# Login Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/login` stub with the static login form in layout C (dark header bar with the Landchecker logo, centered form card on a light page). Signing in does nothing yet.

**Architecture:** `src/pages/LoginPage.tsx` is a presentational component rendered by the existing `/login` route. Styled with Tailwind classes and the theme colours from `src/index.css`. The logo is a file in `src/assets/`, wrapped in a router `Link` to `/`. No state, no new dependencies. Behaviour is pinned by tests first; the look is checked in a real browser.

**Tech Stack:** React 19, React Router 8 (declarative), Tailwind 4, TypeScript, Vite, Vitest + React Testing Library (jsdom), Docker.

**Spec:** `docs/superpowers/specs/2026-12-05-login-page-design.md` (including its "Revision after routing" section)

All npm commands run in the container: `docker compose run --rm -T web npm run <script>`. Never `npm install` on the host.

## Global Constraints

- Layout C: a dark (`ink`) header bar holding the Landchecker logo, and a centered white form card on the light (`page`) background.
- Static display only: no API call, no session, no server-side messages, no redirect after login.
- The form has: heading "Log in", an Email field, a Password field, a "Log in" button, and a "Forgot password?" link. Nothing else.
- Email: `type="email"`, `autoComplete="email"`. Password: `type="password"`, `autoComplete="current-password"`. Each has an associated label.
- Submitting, by the button or by Enter, is blocked (`noValidate` + `preventDefault`): no request, no navigation, nothing added to the URL. "Forgot password?" does nothing and does not change the URL.
- No new dependencies, no state (inputs uncontrolled).
- The logo is `src/assets/landchecker-logo.svg` with alt text "Landchecker", on the dark bar only; it links to `/`.
- Log in button: background `brand`, text `ink`. "Forgot password?": `brand-text`.
- At 360px and 320px wide: no horizontal scrolling.
- Tests check roles and text, not class names.

## Review Focus

1. Log in clicked or the form submitted with an invalid email (`not-an-email`) or empty fields: still nothing happens (no validation bubble, no request, URL unchanged). (Task 1)
2. "Forgot password?" clicked: no `#` appended, no jump. (Task 1)
3. Narrow phone, 360px and 320px: no horizontal scrolling, card not clipped. (Task 2)
4. Short window (740x360): a card taller than the window scrolls instead of being clipped at the top. (Task 2)
5. Production image: the logo is served from `/assets/` and renders, including on a direct load of `/login`. (Task 2)

---

### Task 1: Login form behaviour and markup

**Files:**
- Create: `src/assets/landchecker-logo.svg`, `src/pages/LoginPage.test.tsx`
- Modify: `src/pages/LoginPage.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: the `/login` route in `src/App.tsx` (unchanged), theme colours `ink`, `page`, `brand`, `brand-text`.
- Produces: `LoginPage()` default export, no props; must render inside a router.

- [ ] **Step 1: Add the logo** — copy `C:/Users/jayde/AppData/Local/Temp/claude/s/431861831942/scratchpad/lc-site/nav-logo.svg` to `src/assets/landchecker-logo.svg`. Expected: contains `fill="#FF5E38"` (mark and lettering are both orange).

- [ ] **Step 2: Write failing tests** in `src/pages/LoginPage.test.tsx` (render inside `MemoryRouter`):
  - logo: `getByRole('img', { name: 'Landchecker' })` has an `.svg` src, and `getByRole('link', { name: 'Landchecker' })` has `href="/"`.
  - heading "Log in"; Email field `type=email`, `autocomplete=email`; Password field `type=password`, `autocomplete=current-password`.
  - button "Log in" `type=submit`; link "Forgot password?".
  - `fireEvent.submit(form)` returns `false`, no `fetch`, URL and `search` unchanged, with `not-an-email` typed.
  - clicking Log in with `not-an-email`: a document `submit` listener sees `defaultPrevented === true`; the form has `noValidate`.
  - clicking "Forgot password?" returns `false` from `fireEvent.click`, hash stays empty.

  In `src/App.test.tsx`: `/login` test now expects the login form (heading, Email field) and the `Landchecker` link to `/`; the navigation test goes back home by clicking the `Landchecker` link instead of "Home".

- [ ] **Step 3: Run tests, expect FAIL** — `docker compose run --rm -T web npm run test`. Expected: logo, fields, button and link tests fail on the stub.

- [ ] **Step 4: Implement `LoginPage`** with Tailwind classes: full-height column; `header` with `bg-ink` holding `<Link to="/">` around the `img`; `main` that centres the card with padding and `min-height` (not fixed height); `form noValidate onSubmit={preventDefault}` as a white rounded card (`max-w-sm w-full`); labels above full-width inputs (at least `h-10`, visible border); full-width `bg-brand text-ink font-semibold` button; centred `text-brand-text` link with `onClick={preventDefault}`. Visible focus outlines (2px) on inputs, button, links. No `PageShell`.

- [ ] **Step 5: Run lint, format:check, test, build** in the container. Expected: all exit 0.

- [ ] **Step 6: Commit** `feat: build the static login form in layout C`.

---

### Task 2: Browser checks, production image, README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Dev checks** — with the dev server up, use the scratchpad `checkers/shot.mjs` on `/login` at `1280 800`, `360 740`, `320 640`, and `740 360 true` (full page). Expected: `overflowX` false for the first three; `h1` "Log in". Read each PNG: dark bar with legible logo, white card centred, orange button with dark label, dark-orange link; full card visible in the short capture. Fix and repeat if not.
- [ ] **Step 2: Production** — build and run `landchecker-web:prod` on 8080; `shot.mjs http://localhost:8080/login 1280 800` (direct load) shows the form; the logo asset under `/assets/` answers `200 image/svg+xml`; `/assets/missing.svg` answers 404. Stop the container.
- [ ] **Step 3: README** — `/login` described as a static login form (signing in does nothing yet, the backend is in development) instead of "still a stub". Prettier check passes.
- [ ] **Step 4: Final run** — lint, format:check, test, build in the container all pass; leave the dev server running.
- [ ] **Step 5: Commit** `docs: describe the login form in the README`.
