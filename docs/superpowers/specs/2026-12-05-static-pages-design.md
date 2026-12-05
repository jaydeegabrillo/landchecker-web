# landchecker-web: static SPA pages (design)

Date: 2026-12-05
Status: draft, awaiting owner approval
Size: project (five pages, a shared header, a sample-data layer)

## Intent and why

The owner wants every page of the customer-facing app built now, as static
screens, while the Rails API (properties, watchlist, JWT auth, ActionCable) is
still being built. The point is to see and review every screen and every state
(results, empty, loading, error, live-change badges) by clicking around, and to
make the later switch to the real API a change in one place, not a rewrite of
the screens. Everything stays a single-page app.

## Pages (from the owner's list)

| Route | Page | Key UI |
|---|---|---|
| `/` | Property search / explore | Filter bar (listing type rent/sale, property type, rooms, min/max price on effective price), sort control, property cards (price, optional discount price, rooms, property type, listing type, status, watchlist toggle), pagination |
| `/properties/:id` | Property detail | Full description, address, pricing (discount vs price), rooms, property type, listing type, availability status, add/remove watchlist, live status/price badges |
| `/watchlist` | Watchlist | Grid of saved properties, remove button, empty state, live status/price change indicators |
| `/login`, `/register` | Login / register | Email/password forms with validation, loading and error states |
| `*` | Not found | Clean fallback for unknown URLs and for an unknown property id |

## Goals

- All five pages exist at those routes and work on sample data (option A,
  chosen by the owner): filters, sort and pagination really filter the sample
  listings; the watchlist toggle really adds and removes; the forms really
  validate and show loading and error states.
- Every state the owner listed can be reached by clicking, without editing code.
- The screens never touch sample data directly. They call one data module whose
  functions are shaped like the future API (approach 1, chosen by the owner), so
  wiring the API later changes that module only.
- A shared header on every page: logo (links to `/`), Explore, Watchlist with a
  count of saved properties, Log in.
- Looks right from 320px phone width to desktop; on-brand with the existing
  theme (`ink`, `page`, `brand`, `brand-text`) and the login page's layout C.
- Tests for each page's behaviour; lint, format, test and build pass in Docker,
  and the production image serves every route on a direct load.

## Non-goals

- Any network call: no `fetch` to the API, no WebSocket/ActionCable connection,
  no real authentication, no tokens stored.
- Persisting anything across a reload (watchlist, "logged in" state).
- Protecting routes: `/watchlist` does not require login yet.
- Free-text search by address or keyword (the owner's "search/sort controls" is
  read as the filters plus sort; see Decisions).
- Images or maps for properties (the field list has none).
- Changes to `landchecker-api`.

## Anti-goals

- Screens that will need rewriting when the API lands, because they reach into
  sample data or fake timers themselves.
- Filters that are lost on refresh, Back, or a shared link.
- A price filter or sort that ignores the discount price.
- Controls that look interactive but do nothing (unlike the earlier login stub,
  every control here does something on sample data), except actions that only
  the backend can perform, which say so (see Decisions: "Forgot password?").
- Forms that send credentials anywhere or put them in the URL.
- New dependencies for things the app can do in a few lines (state libraries,
  form libraries, UI kits, data-fetching libraries).

## Constraints

- Builds on what exists on `develop`: React 19, React Router 8 (declarative
  `<BrowserRouter>` / `<Routes>`), Tailwind 4 with the brand theme in
  `src/index.css`, Vite, TypeScript, Vitest + React Testing Library, Docker
  (dev container and nginx production image). No new dependencies.
- npm runs only inside the container; the lockfile keeps its Linux packages.
- The nginx and Vite servers already return `index.html` for any path, so the
  new routes need no server change.
- Tests check roles and text, never class names.
- Brand text colours as already decided: links in `brand-text` (`#c8421f`),
  dark text on the orange `brand` button.

## Approaches considered

| | How the screens get data | Trade-off |
|---|---|---|
| **1 (chosen)** | A fake API module: async functions shaped like the future endpoints, backed by sample data with a short delay | Loading and error states appear naturally; the API swap touches one module |
| 2 | Pages import sample data and filter inline | Less code now; every page rewritten later; loading states never exercised |

Interactivity: the owner chose **A** (working on sample data) over B (pure
display, controls inert).

## Decisions

Decided with the owner:
- Static pages, SPA, working on sample data (A).
- A fake API layer (1).
- The routes and key UI in the table above.
- One price range, always available, whatever the listing type (B).

My calls (owner can overrule):

**Data and fields**
- A property has: `id`, `title`, `description`, `address` (street, suburb,
  state, postcode), `price`, `discount_price` (optional), `rooms`,
  `property_type` (house, apartment, townhouse, unit, land), `listing_type`
  (`sale` or `rent`), `status` (`available`, `under_offer`, `sold`, `leased`).
  Field names follow the owner's wording so they can match the API's JSON.
- Rent prices are weekly (`$650 /week`); sale prices are totals (`$1,250,000`).
  Prices are whole Australian dollars.
- Effective price = `discount_price` when present, otherwise `price`. The price
  filter and price sort use it. Cards and the detail page show the effective
  price, with the original price struck through when discounted.
- About 30 sample listings, a mix of rent and sale, types, room counts,
  statuses and discounts, enough for at least three pages of results.

**Fake API module** (`src/api/`)
- Functions: `listProperties(filters, sort, page)` returning
  `{ items, page, totalPages, totalCount }`; `getProperty(id)` returning the
  property or a not-found result; `getWatchlist()`, `addToWatchlist(id)`,
  `removeFromWatchlist(id)`; `login(email, password)`;
  `register(name, email, password)`. Each waits a short delay (about 300 ms;
  zero in tests) so loading states show. The watchlist goes through this module
  too, because the real watchlist will live on the server per user; the fake
  keeps it in memory.
- Errors use the existing API's envelope, `{ error: { code, message, details } }`,
  with per-field messages in `details` (for example
  `details.email: ["has already been taken"]`). A failed login is
  `invalid_credentials` / "Invalid email or password", as in `landchecker-api`.
  The forms show field errors under their fields and other errors as one
  message above the form.
- Reaching error states by clicking: logging in with the password `wrong`, or
  registering with the email `taken@example.com`, fails. For the other screens,
  adding `simulate=error` to the address (for example `/?simulate=error`,
  `/properties/3?simulate=error`, `/watchlist?simulate=error`) makes the fake
  module's calls fail, so each page's error state (with a "Try again" action)
  can be seen. Only the fake module reads `simulate`; it disappears with the
  fake.
- Live updates: `subscribeToPropertyUpdates(callback)` returns an unsubscribe
  function and is the one place ActionCable will plug in. For now the fake sends
  a few update events (a price drop, a status change) a few seconds after a page
  subscribes, each `{ id, price?, discount_price?, status?, changed_at }`. The
  screens apply them to what they show and badge the changed listing ("Price
  dropped" / "Now under offer" etc.), on Explore cards, the detail page and the
  watchlist. So the real update path is built and tested now; no `recent_change`
  field is invented.

**Explore page (`/`)**
- Filters, sort and page live in the URL query string
  (`?listing_type=rent&property_type=apartment&rooms=2&min_price=…&max_price=…&sort=price_asc&page=2`),
  so refresh, Back and shared links keep them. Changing a filter resets to
  page 1. Unknown or invalid values in the URL are ignored (treated as "any").
- The min/max price filter is always available as one range on the effective
  price, whatever the listing type (owner's decision, option B). With "Any"
  listing type, a low range naturally returns rentals and a high range sales.
- Rooms filter means "at least N" (1+, 2+, 3+, 4+, 5+).
- Sort options: newest (default), price low to high, price high to low.
- Numbered pagination, 9 per page, with previous/next. No infinite scroll.
- A "no properties match" empty state with a "Clear filters" action.
- A loading state while results load; a min price above the max shows a short
  inline message and no results, not an error.

**Property detail (`/properties/:id`)**
- An id that does not exist (or is not a number) shows the not-found page
  content with a link back to Explore.
- A "Back to results" link returns to the explore page with the filters the
  user came from (browser history when available, otherwise `/`).

**Watchlist**
- Read and changed only through the fake API module's watchlist functions; a
  React context shares the saved ids across pages so the header count, cards,
  detail page and `/watchlist` stay in step. The fake keeps it in memory, so it
  clears on reload. No login required yet.
- The header shows the saved count. The toggle on cards and the detail page has
  an accessible name ("Add to watchlist" / "Remove from watchlist") and shows
  its state visually.
- `/watchlist` lists saved properties in the same card style, each with a
  remove button; empty state: "No saved properties yet" with a link to Explore.

**Login and register**
- Both use the existing layout C card. `/login` keeps its current look; the
  form now validates (email format, password required) on submit and shows a
  loading state on the button, then either an error message (password `wrong`)
  or a success state. Register has Name (required, at most 100 characters, as
  the existing API requires), Email, Password (at least 8 characters) and
  Confirm password.
- Success does not really log in. It shows a confirmation and links to Explore;
  the header's "Log in" does not change into a user menu yet.
- "Forgot password?" stays inert (no backend), as on the current login page.
- Each form links to the other ("No account? Register" / "Have an account? Log
  in").
- `noValidate` stays on, so the app's own messages are shown, not the
  browser's.

**Not found**
- Restyled to sit under the shared header, with a link to Explore.

**Layout and look**
- The shared header is the login page's dark bar, extended with the nav links.
  The login and register pages use it too.
- Cards: white, rounded, on the light page, in a responsive grid (1 column on
  phones, 2 on tablets, 3 on desktop). Status and listing type as small badges.
- The placeholder `PageShell` and `HomePage` are removed.
- The README's page list is updated.

## Done means

- Each route renders its page in dev and in the production image, including on
  a direct load or refresh.
- On `/`: each filter, the sort and pagination change the results correctly on
  the sample data, survive a refresh and Back, and an impossible combination
  shows the empty state. Price filtering and sorting use the effective price.
- The watchlist toggle on a card, on the detail page and on `/watchlist` keeps
  all three in step, and the header count matches. The empty watchlist state is
  reachable.
- `/properties/<unknown id>` and `/nope` show not found.
- Login and register show validation errors, a loading state, the error state
  (via the documented values) and the success state.
- Live-change badges are visible on the listings that carry a recent change.
- No network requests are made by any page.
- No horizontal scrolling at 320px on any page.
- `npm run lint`, `format:check`, `test`, `build` pass in the container.

## Left to the builder

Sample data content (titles, suburbs, descriptions), exact spacing and font
sizes, icons (drawn inline, no icon library), file layout inside `src/`, the
exact wording of small labels and messages, and page `<title>`s.
