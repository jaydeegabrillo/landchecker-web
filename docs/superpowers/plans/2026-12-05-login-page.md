# Login Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static login page in layout C (dark header bar with the Landchecker logo, centered form card on a light page) that replaces the starter page. Signing in does nothing yet.

**Architecture:** One presentational React component, `LoginPage`, rendered by `App`. The logo is a file in `src/assets/`. Plain CSS in one file. No state, no router, no new dependencies. Behavior (what the form does and does not do) is pinned by tests first; the look is added afterwards and checked in a real browser.

**Tech Stack:** React, TypeScript, Vite, Vitest + React Testing Library (jsdom), plain CSS, the existing Docker setup.

**Spec:** `docs/superpowers/specs/2026-12-05-login-page-design.md`

All commands run in Git Bash from the repo root (`landchecker-web/`). Unit-test commands use the host's `node_modules`; Task 3 re-runs everything in the container.

## Global Constraints

- Layout C: a dark header bar holding the Landchecker logo, and a centered form card on a light page.
- Static display only: no API call, no session, no server-side messages, no redirect after login.
- The form has: heading "Log in", an Email field, a Password field, a "Log in" button, and a "Forgot password?" link. Nothing else.
- Email: `type="email"` with email autocomplete. Password: `type="password"` with current-password autocomplete. Each has a properly associated label.
- Submitting, by the button or by Enter in a field, is blocked: no request, no navigation, nothing added to the URL. The "Forgot password?" link does nothing and does not change the URL.
- No new dependencies, no router, no CSS framework, no state (inputs are uncontrolled).
- The logo is a file in `src/assets/` with the alt text "Landchecker", and it sits on the dark bar only (it has white lettering).
- Brand orange is `#FF5E38`. White text on it is only about 3:1 contrast, so the Log in button uses dark text on the orange and the "Forgot password?" link uses a darker orange.
- At a 360px-wide window the card fits with no horizontal scrolling.
- Everything keeps running in Docker, including the production image.
- `src/config.ts` and its tests stay as they are.

## Review Focus

1. Log in clicked, or the form submitted, with an invalid email (`not-an-email`) or empty fields: still nothing happens: no browser validation bubble, no request, URL unchanged. (Task 1)
2. "Forgot password?" clicked: no `#` appended to the URL, no jump to the top of the page. (Task 1)
3. Narrow phone, 360px and also 320px: no horizontal scrolling, card not clipped. (Task 2)
4. Short window (landscape phone, about 360px tall): a card taller than the window scrolls into view instead of being clipped at the top. (Task 2)
5. Production image: the logo is served from `/assets/` (the nginx rule that returns 404 for missing assets must not break it) and actually renders. (Task 3)

## Plan calls beyond the spec

- **Colours.** The website's header is transparent over its hero, so there is no solid header colour to sample. These come from the website's own CSS variables instead: dark `#231f23` (the bar), light page `#f7f6f5`, accent `#ff5e38`. White card. Dark text `#231f23` on the orange button is about 5.3:1; the link colour `#c8421f` on white is about 4.9:1; both pass the 4.5:1 minimum.
- **`noValidate` on the form**, so the browser's own validation bubbles cannot appear: Log in then truly does nothing. Remove it when real sign-in lands.
- **Visual checks use a throwaway script** (Task 2) in a scratch directory outside the repo, driving the host's Chrome with `puppeteer-core`. Nothing is added to the repo's dependencies.

## File Structure

| File | Responsibility |
|---|---|
| `src/assets/landchecker-logo.svg` | The Landchecker wordmark, copied from the website |
| `src/LoginPage.tsx` | The page: markup and the "does nothing" handlers |
| `src/LoginPage.css` | Layout C styling |
| `src/LoginPage.test.tsx` | Behavior tests for the page |
| `src/App.tsx`, `src/App.test.tsx` | Render the page; test that it shows and makes no request |
| `src/index.css` | Global reset, page background, font |
| `README.md` | "starter page" wording updated |

---

### Task 1: Login page behavior (no styling yet)

**Files:**
- Create: `src/assets/landchecker-logo.svg`, `src/LoginPage.tsx`, `src/LoginPage.test.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`

**Interfaces:**
- Produces: `src/LoginPage.tsx` default-exports `LoginPage()` (no props). Its markup, which Task 2 styles by these exact class names:

```
div.login
  header.login-bar > img.login-logo (alt "Landchecker")
  main.login-main
    form.login-card (noValidate)
      h1.login-title "Log in"
      div.login-field > label[for=login-email] "Email" + input#login-email
      div.login-field > label[for=login-password] "Password" + input#login-password
      button.login-button[type=submit] "Log in"
      a.login-link[href="#"] "Forgot password?"
```
`src/App.tsx` default-exports `App()` rendering `<LoginPage />`.

- [ ] **Step 1: Add the logo asset**

Copy `C:/Users/jayde/AppData/Local/Temp/claude/s/431861831942/scratchpad/lc-site/nav-logo.svg` to `src/assets/landchecker-logo.svg`. If that file is gone, re-extract it: it is the inline `<svg>` inside `a.brand_navbar` (class `logo-nav-2`) on https://landchecker.com.au/.
Run: `head -c 120 src/assets/landchecker-logo.svg; grep -c "#FF5E38" src/assets/landchecker-logo.svg; grep -c 'fill="white"' src/assets/landchecker-logo.svg`
Expected: starts with `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="29" viewBox="0 0 140 29"`, then two counts of at least 1.

- [ ] **Step 2: Write the failing tests**

`src/LoginPage.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'

describe('LoginPage', () => {
  it('shows the Landchecker logo', () => {
    render(<LoginPage />)
    const logo = screen.getByRole('img', { name: 'Landchecker' })
    expect(logo).toHaveAttribute('src', expect.stringContaining('.svg'))
  })
  it('has a Log in heading', () => {
    render(<LoginPage />)
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
  it('has labelled Email and Password fields', () => {
    render(<LoginPage />)
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
  })
  it('has a Log in button and a Forgot password? link', () => {
    render(<LoginPage />)
    expect(screen.getByRole('button', { name: 'Log in' })).toHaveAttribute(
      'type',
      'submit',
    )
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toBeInTheDocument()
  })
})

describe('LoginPage is a static display', () => {
  it('blocks form submission: no request, nothing in the URL', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { container } = render(<LoginPage />)
    const before = window.location.href
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'not-an-email' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret' },
    })
    const form = container.querySelector('form') as HTMLFormElement
    expect(fireEvent.submit(form)).toBe(false) // false means preventDefault ran
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(window.location.href).toBe(before)
    expect(window.location.search).toBe('')
  })
  it('clicking Log in is prevented even with an invalid email', () => {
    const seen: boolean[] = []
    const onSubmit = (e: Event) => seen.push(e.defaultPrevented)
    document.addEventListener('submit', onSubmit)
    try {
      render(<LoginPage />)
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'not-an-email' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    } finally {
      document.removeEventListener('submit', onSubmit)
    }
    expect(seen).toEqual([true])
  })
  it('Forgot password? does nothing and leaves the URL alone', () => {
    render(<LoginPage />)
    const link = screen.getByRole('link', { name: 'Forgot password?' })
    expect(fireEvent.click(link)).toBe(false)
    expect(window.location.hash).toBe('')
  })
})
```

`src/App.test.tsx` (replace the whole file; the starter-page test goes, the no-request guard stays):

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows the login page', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    render(<App />)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test`
Expected: FAIL. `LoginPage.test.tsx` cannot resolve `./LoginPage`; in `App.test.tsx`, "shows the login page" cannot find a heading named "Log in" (the starter page is still there).

- [ ] **Step 4: Implement `LoginPage` in `src/LoginPage.tsx`**

`export default function LoginPage()` returning the markup in the Interfaces block. Import the logo with `import logoUrl from './assets/landchecker-logo.svg'` for the `img` `src`. The form has `noValidate` and `onSubmit` that calls `event.preventDefault()`; the link's `onClick` calls `event.preventDefault()`. No state, no effects, no CSS import yet.

- [ ] **Step 5: Render it from `src/App.tsx`**

`App` returns `<LoginPage />` and nothing else; remove the starter markup and its `config` import.

- [ ] **Step 6: Run everything**

Run: `npm run test && npm run lint && npm run format:check && npm run build`
Expected: all exit 0; Vitest reports 3 files and 14 tests passed (7 login page, 2 app, 5 config). If `format:check` fails, run `npm run format` and re-check.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add static login page with tests"
```

---

### Task 2: Layout C styling and visual checks

**Files:**
- Create: `src/LoginPage.css`
- Modify: `src/LoginPage.tsx` (import the CSS), `src/index.css`

**Interfaces:**
- Consumes: the class names from Task 1's markup block.
- Produces: the finished look. No new exports.

- [ ] **Step 1: Write the styles**

`src/LoginPage.css`, imported by `LoginPage.tsx`, styles the Task 1 classes with these values:
- Page: full-height column (`min-height: 100vh`). Background `#f7f6f5`, text `#231f23`.
- `.login-bar`: background `#231f23`, logo left-aligned and vertically centred, horizontal padding 2rem (1rem at phone widths). `.login-logo` is about 1.8rem tall with `width: auto`.
- `.login-main`: fills the rest and centres the card both ways using `min-height`/padding, not a fixed height, so a tall card can scroll (Review Focus 4).
- `.login-card`: white, `max-width: 24rem`, `width: 100%`, padding 2rem (1.5rem at phone widths), rounded corners, soft shadow, with at least 1rem of page visible on each side at 320px.
- Labels sit above full-width inputs, each input at least 2.5rem tall with a visible border.
- `.login-button`: full width, background `#ff5e38`, text `#231f23`, bold.
- `.login-link`: `#c8421f`, centred under the button.
- Every interactive element has a clearly visible keyboard focus style (an outline of at least 2px).

In `src/index.css`, remove the starter-era `main { max-width: 40rem; ... }` rule and set the system font stack (keep the box-sizing reset).

- [ ] **Step 2: Set up the throwaway checker (outside the repo)**

In a scratch directory (not in the repo): `npm init -y && npm install puppeteer-core`. Write `shot.mjs` taking `url width height output [fullPage]`. It launches `C:\Program Files\Google\Chrome\Application\chrome.exe` headless, sets that viewport, opens the URL, waits for the network to go idle, saves a PNG, and prints one JSON line with: `overflowX` (`document.documentElement.scrollWidth > window.innerWidth`), `scrollHeight`, `innerHeight`, `logoLoaded` (the `img[alt="Landchecker"]` is complete with `naturalWidth > 0`), and `barBackground` (computed `background-color` of `.login-bar`).

- [ ] **Step 3: Start the dev container**

Run: `docker compose up --build -d`, then `timeout 90 bash -c 'until curl -sf http://localhost:5173/ > /dev/null; do sleep 1; done'; echo $?`
Expected: `0`.

- [ ] **Step 4: Check desktop, phone, narrow phone and short window**

Run `node shot.mjs http://localhost:5173/ 1280 800 desktop.png`, then `360 740 phone.png`, `320 640 narrow.png`, and `740 360 short.png true` (full-page for the short one).
Expected, from the printed JSON: `overflowX` is `false` for desktop, phone and narrow; `logoLoaded` is `true` for all; `barBackground` is `rgb(35, 31, 35)`. For `short.png`, `scrollHeight` may exceed `innerHeight`.
Then open each PNG with the Read tool and confirm: a dark bar across the top with the logo legible (orange mark, white lettering); a white card centred on a light page; heading "Log in", two labelled fields, an orange button with dark label, a dark-orange "Forgot password?" below it; in `phone.png` and `narrow.png` the card has margin on both sides and is not cut off; in `short.png` the whole card is visible in the full-page capture, top edge included.
If any check fails, fix the CSS and repeat this step.

- [ ] **Step 5: Run the checks in the repo**

Run: `npm run test && npm run lint && npm run format:check && npm run build`
Expected: all exit 0, 14 tests passed.

- [ ] **Step 6: Commit**

```bash
docker compose down
git add -A
git commit -m "feat: style the login page in layout C"
```

---

### Task 3: README, production image, final verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: the finished page and `shot.mjs` from Task 2.

- [ ] **Step 1: Update the README wording**

Replace the sentence "Right now this repo holds the development environment and a starter page. Features come later." with: "Right now this repo holds the development environment and a static login page. Signing in does nothing yet, because the login backend is still in development. More features come later." Run `npx prettier --check README.md` and fix if needed.

- [ ] **Step 2: Build and run the production image**

Run: `docker build --target prod -t landchecker-web:prod . && docker run -d --rm -p 8080:80 --name landchecker-web-prod landchecker-web:prod`
Expected: build succeeds; container starts.

- [ ] **Step 3: Verify the logo is served and renders**

Run: `docker run --rm --entrypoint ls landchecker-web:prod //usr/share/nginx/html/assets` (set `MSYS_NO_PATHCONV=1` if Git Bash rewrites the path).
Expected: lists a `landchecker-logo-<hash>.svg` file.
Run: `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' http://localhost:8080/assets/<that file name>`
Expected: `200 image/svg+xml`.
Run: `node shot.mjs http://localhost:8080/ 1280 800 prod.png`
Expected: `logoLoaded` is `true`, `overflowX` is `false`. Read `prod.png`: it looks like `desktop.png`.
Run: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/assets/missing.svg`
Expected: `404` (the missing-asset rule still works).

- [ ] **Step 4: Run the spec's "Done means" checks from a clean state**

Run: `docker stop landchecker-web-prod; docker compose down -v && docker compose up --build -d`, wait for the server, then `node shot.mjs http://localhost:5173/ 360 740 final-phone.png` (expect `overflowX` `false`, `logoLoaded` `true`).
Run: `docker compose run --rm -T web npm run lint && docker compose run --rm -T web npm run format:check && docker compose run --rm -T web npm run test && docker compose run --rm -T web npm run build`
Expected: all exit 0; 14 tests passed. Then `docker compose down`.

- [ ] **Step 5: Confirm the tree is clean and commit**

Run: `git status --short`
Expected: only `README.md` modified; nothing from the scratch directory, no `.env`.

```bash
git add README.md
git commit -m "docs: describe the login page in the README"
```
