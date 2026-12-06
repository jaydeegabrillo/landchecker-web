# landchecker-web: login page (design)

Date: 2026-12-05
Status: approved (2026-12-05)
Size: small change (one static screen)

## Intent and why

`landchecker-web` needs a login screen as its first real page. The backend for
login and users is still being built, so this change is a **static display
only**: the screen looks right and has the right fields, but signing in does
nothing yet. Wiring it to the API comes later, once the backend exists.

## Goals

- Opening the app shows a login page in the layout the owner chose (option C):
  a dark header bar with the Landchecker logo, and a centered form card on a
  light page.
- The logo is the real Landchecker wordmark from landchecker.com.au, shown on
  the dark bar.
- The form has an Email field, a Password field, a Log in button and a
  "Forgot password?" link.
- It looks right from phone width to desktop.
- It has tests, and lint, format, test and build still pass in Docker.

## Non-goals

- Real sign-in: no API call, no session, no server-side error messages, no
  redirect after login.
- Sign-up, password reset, "remember me", social login.
- Routing, state management, UI libraries, form libraries.
- Favicon or any other branding change.
- Changes to `landchecker-api`.

## Anti-goals

- A form that sends credentials anywhere, including into the URL. A plain HTML
  form with no handler submits as a GET and puts the typed email and password in
  the address bar; pressing Enter in a field must not do that.
- Controls that misbehave. The Log in button and the "Forgot password?" link do
  nothing, on purpose, and nothing else on the page should surprise anyone.
- A logo that is hard to read. The wordmark is designed for the website's dark
  header, so it sits on the dark bar, never on the light page.

## Constraints

- Builds on the existing setup (Vite, React, TypeScript, Vitest, Docker; see
  `2026-12-05-react-docker-setup-design.md`). No new dependencies.
- No router: the login page is the only view.
- Plain CSS, no CSS framework.
- The logo is Landchecker's artwork, copied from their website at the owner's
  request: the header wordmark (an inline SVG, mark and lettering both orange
  `#FF5E38`, about 5.4:1 contrast on the dark bar).
- Everything keeps running in Docker, including the production image.

## Approaches considered

| | Layout | Trade-off |
|---|---|---|
| A | Split screen: dark logo panel left, form right | Most "marketing" feel, but needs a tagline or image to fill the panel |
| B | Centered card on a dark page | Simplest, nothing to fill; my recommendation |
| **C (chosen)** | Light page with a dark header bar holding the logo, centered form card | Mirrors the website; lightest look |

## Decisions

Decided with the owner:
- Static display only, because the login and users backend is in development.
- Layout C.
- The logo comes from landchecker.com.au.

My calls (not yet agreed, owner can overrule):
- The login page replaces the starter page. `App` renders it; the starter's
  "API: ..." line goes away. `src/config.ts` stays for when the page talks to
  the API.
- Fields: Email (`type="email"`, email autocomplete) and Password
  (`type="password"`, current-password autocomplete), each with a properly
  associated label. Heading "Log in". Nothing else on the form.
- Submitting, by the button or by Enter in a field, is blocked: no request, no
  navigation, nothing added to the URL. The "Forgot password?" link also does
  nothing and does not change the URL.
- No state: the inputs are uncontrolled.
- The logo is stored as a file in `src/assets/` and shown with the alt text
  "Landchecker".
- White text on the brand orange is only about 3:1 contrast, which is too low
  for normal-size text. The Log in button uses dark text on the orange
  (about 6:1) and the "Forgot password?" link uses a darker orange.
- The dark bar's colour is sampled from the website's header, falling back to a
  near-black if that cannot be found.
- The README's "starter page" wording is updated.

## Done means

- `docker compose up` shows the login page at http://localhost:5173 in layout
  C, and at a 360px-wide window the card fits with no horizontal scrolling.
- Clicking Log in, or pressing Enter in a field, changes nothing: no network
  request, and the URL stays the same.
- Tests cover: the logo with its alt text, labelled Email and Password fields
  (the password field masks input), the Log in button and "Forgot password?"
  link being present, and submitting making no request.
- `npm run lint`, `format:check`, `test` and `build` pass inside the
  container, and `docker build --target prod` serves the page and its logo.

## Revision after routing (2026-12-05)

The routing, Tailwind and favicon change
(`2026-12-05-routing-tailwind-favicon-design.md`) landed first, at the owner's
request. The owner then asked for the form to be built now ("there is no point
in creating a login page without a login form"). What changes from the above:

- The login page is the `/login` route, replacing the stub there. `/` stays the
  home placeholder; the starter page is no longer replaced, and the README's
  `/login` wording changes from "still a stub" to a static login form.
- "No router" and "Plain CSS, no CSS framework" are dropped: the page is styled
  with Tailwind classes and the brand colours in the theme (`ink`, `page`,
  `brand`, `brand-text`). "No new dependencies" still holds.
- The favicon is no longer a non-goal; it is already done.
- My call: the logo in the dark bar links to `/`, so the login page is never a
  dead end (it replaces the stub's "Home" link). Its accessible name is the
  logo's alt text, "Landchecker".
- My call: the login page does not use the placeholder `PageShell`; layout C has
  its own header bar.

Everything else above (layout C, the fields, blocked submission, `noValidate`,
contrast choices, no state) is unchanged.

## Left to the builder

Spacing, font sizes, exact colours, focus styles, file layout inside `src/`, the
page `<title>`, and the wording of small labels.
