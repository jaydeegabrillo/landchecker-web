# Static SPA Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the explore, property detail, watchlist, login, register and not-found pages as a single-page app that works on sample data through a fake API module.

**Architecture:** Screens call only `src/api` (async functions shaped like the future Rails endpoints, backed by sample data, a delay, an in-memory watchlist, and a fake live-update feed). A layout route renders the shared header above every page. A `WatchlistProvider` shares saved properties across pages. Explore keeps filters, sort and page in the URL.

**Tech Stack:** React 19, React Router 8 (declarative), Tailwind 4 (theme `ink`, `page`, `brand`, `brand-text`), TypeScript, Vitest + React Testing Library (jsdom), Docker.

**Spec:** `docs/superpowers/specs/2026-12-05-static-pages-design.md`

All npm commands run in the container: `docker compose run --rm -T web npm run <lint|format|format:check|test|build>`. Never `npm install` on the host. "Run the checks" below means lint, format:check, test and build, all exit 0 (run `format` first if format:check fails).

## Global Constraints

- No network calls (no `fetch`, no WebSocket), no new dependencies, nothing persisted across reloads.
- Screens never import sample data or set fake timers; they import from `src/api` only.
- Effective price = `discount_price ?? price`; the price filter, price sort and displayed price use it; a discounted listing also shows the original price struck through.
- Prices: whole AUD via `Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 })`; rent adds ` /week`.
- Errors use `{ error: { code, message, details } }` semantics via `ApiError`; login failure is `invalid_credentials` / "Invalid email or password"; taken email is `details.email: ["has already been taken"]`.
- Error triggers: password `wrong`; email `taken@example.com`; `simulate=error` in the browser address makes every fake call fail.
- One price range, always available, whatever the listing type.
- Explore URL keys: `listing_type`, `property_type`, `rooms` (at least N), `min_price`, `max_price`, `sort` (`newest` default, `price_asc`, `price_desc`), `page`. Invalid values are treated as "any"/default. Changing a filter or sort resets to page 1. 9 per page.
- Register: Name required, at most 100 characters; password at least 8; confirm must match. `noValidate` on both forms; "Forgot password?" stays inert.
- Tests check roles, labels and text, never class names. Links in `brand-text`; dark text on the `brand` button; visible 2px focus outlines.
- No horizontal scrolling at 320px on any page.

## Review Focus

1. Hand-edited URLs on `/`: `?rooms=abc&sort=bogus&listing_type=boat&page=-2` behaves like no filters; `?page=99` shows the last page, not an empty one. (Task 3)
2. Min price above max price: an inline message, no results, no error state. (Task 3)
3. Clicking the watchlist toggle on a card saves it without opening the property (the toggle is not inside the card's link). (Task 3)
4. A live update for a listing that is not on screen, or arriving after the page is left, causes no error; one for a watched listing shows on `/watchlist`. (Tasks 3 and 5)
5. `/properties/abc`, `/properties/999` and `/properties/3/extra` show not found. (Task 4)

## Plan calls beyond the spec

- **`listed_at`** (ISO date) is added to the property shape: "newest" sort needs it.
- **Page past the end** is clamped to the last page by `listProperties`; `totalPages` is at least 1.
- **Min > max** is caught by the page before calling the API.
- **Price inputs apply on submit** (Enter or an "Apply" button); the three selects and sort apply on change. This avoids a URL change per keystroke.
- **"Back to results"**: explore cards pass `state={{ from: '/' + search }}`; the detail page links there, else to `/`.
- **A failed watchlist toggle** leaves the state unchanged; no extra message (with `simulate=error` the page itself already shows its error state).
- **Tests reset the fake** in `src/test/setup.ts`: zero delay, no scheduled updates, empty watchlist, address back to `/`.

## File Structure

| File | Responsibility |
|---|---|
| `src/api/types.ts` | `Property`, `Filters`, `Sort`, `PageResult`, `User`, `PropertyUpdate`, `ApiError` |
| `src/api/sampleProperties.ts` | 30 sample listings |
| `src/api/fakeApi.ts` | The fake: list, get, watchlist, auth, live updates, test hooks |
| `src/api/index.ts` | The only import path screens use; re-exports the public functions and types |
| `src/lib/price.ts` | `effectivePrice`, `formatPrice` |
| `src/lib/labels.ts` | Display labels for types, listing types, statuses |
| `src/live/useLiveUpdates.ts` | Subscribe hook; `applyUpdate`, `describeUpdate` |
| `src/watchlist/WatchlistContext.tsx` | `WatchlistProvider`, `useWatchlist` |
| `src/components/Layout.tsx`, `SiteHeader.tsx` | Shared header + `<Outlet />` |
| `src/components/PropertyCard.tsx`, `WatchlistToggle.tsx`, `PriceTag.tsx`, `Badges.tsx`, `Pagination.tsx`, `FilterBar.tsx`, `AuthCard.tsx`, `LoadState.tsx` | Reusable UI |
| `src/explore/searchParams.ts` | `parseExploreParams`, `buildExploreSearch` |
| `src/pages/ExplorePage.tsx`, `PropertyDetailPage.tsx`, `WatchlistPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `NotFoundPage.tsx` | Pages |
| `src/App.tsx` | Route table under the layout route, wrapped in `WatchlistProvider` |
| Removed: `src/pages/HomePage.tsx`, `src/pages/PageShell.tsx` | |

---

### Task 1: Data layer (types, sample data, fake API, price helpers)

**Files:**
- Create: `src/api/types.ts`, `src/api/sampleProperties.ts`, `src/api/fakeApi.ts`, `src/api/index.ts`, `src/lib/price.ts`, `src/lib/labels.ts`
- Test: `src/api/fakeApi.test.ts`, `src/lib/price.test.ts`
- Modify: `src/test/setup.ts`

**Interfaces:**
- Produces (`src/api/types.ts`):
```ts
export type ListingType = 'sale' | 'rent'
export type PropertyType = 'house' | 'apartment' | 'townhouse' | 'unit' | 'land'
export type PropertyStatus = 'available' | 'under_offer' | 'sold' | 'leased'
export interface Address { street: string; suburb: string; state: string; postcode: string }
export interface Property {
  id: number; title: string; description: string; address: Address
  price: number; discount_price: number | null; rooms: number
  property_type: PropertyType; listing_type: ListingType
  status: PropertyStatus; listed_at: string
}
export interface Filters {
  listing_type?: ListingType; property_type?: PropertyType
  min_rooms?: number; min_price?: number; max_price?: number
}
export type Sort = 'newest' | 'price_asc' | 'price_desc'
export interface PageResult<T> { items: T[]; page: number; totalPages: number; totalCount: number }
export interface User { id: number; name: string; email: string }
export interface PropertyUpdate {
  id: number; price?: number; discount_price?: number | null
  status?: PropertyStatus; changed_at: string
}
export class ApiError extends Error {
  code: string; details: Record<string, string[]>
  constructor(code: string, message: string, details?: Record<string, string[]>)
}
```
- Produces (`src/api/index.ts`, all async except subscribe): `listProperties(filters: Filters, sort: Sort, page: number): Promise<PageResult<Property>>`; `getProperty(id: number): Promise<Property>` (throws `ApiError('not_found', ...)`); `getWatchlist(): Promise<Property[]>`; `addToWatchlist(id: number): Promise<void>`; `removeFromWatchlist(id: number): Promise<void>`; `login(email: string, password: string): Promise<User>`; `register(name: string, email: string, password: string): Promise<User>`; `subscribeToPropertyUpdates(cb: (u: PropertyUpdate) => void): () => void`; `PAGE_SIZE = 9`; the types above.
- Produces (test hooks, exported from `src/api/fakeApi.ts` only, not from `index.ts`): `configureFakeApi(opts: { delayMs?: number; scheduledUpdates?: { afterMs: number; update: PropertyUpdate }[] })`, `resetFakeApi()`, `pushFakeUpdate(u: PropertyUpdate)`.
- Produces (`src/lib/price.ts`): `effectivePrice(p: Property): number`; `formatPrice(amount: number, listingType: ListingType): string`.
- Produces (`src/lib/labels.ts`): `propertyTypeLabel`, `listingTypeLabel` (`For sale` / `For rent`), `statusLabel` (`Available`, `Under offer`, `Sold`, `Leased`), each `Record<…, string>`.

- [ ] **Step 1: Write the failing tests**

`src/lib/price.test.ts`: `effectivePrice` returns `discount_price` when set, else `price`; `formatPrice(1250000, 'sale')` is `'$1,250,000'`; `formatPrice(650, 'rent')` is `'$650 /week'`.

`src/api/fakeApi.test.ts` (with `configureFakeApi({ delayMs: 0, scheduledUpdates: [] })` from setup):
- sample data: 30 listings, unique ids 1–30, both listing types at least 12 each, every property type and status present, at least 4 discounted, every `discount_price < price`.
- `listProperties({}, 'newest', 1)` → 9 items, `totalCount` 30, `totalPages` 4, sorted by `listed_at` descending.
- `listing_type: 'rent'` → every item is rent; `property_type`, `min_rooms: 3` (every item `rooms >= 3`) likewise.
- price range uses effective price: a discounted listing whose `price` is above `max_price` but `discount_price` within it is included.
- `price_asc` / `price_desc` order by effective price.
- `page: 99` → `page` equals `totalPages`; a filter with no matches → `items` `[]`, `totalCount` 0, `totalPages` 1.
- `getProperty(3)` resolves id 3; `getProperty(999)` rejects with `ApiError` code `not_found`.
- watchlist: empty at start; add 3 and 5 → `getWatchlist()` returns those two properties; remove 3 → only 5; adding twice keeps one.
- `login('a@b.co', 'wrong')` rejects `invalid_credentials` / "Invalid email or password"; other passwords resolve a `User` with that email.
- `register('Ann', 'taken@example.com', 'longenough')` rejects with `details.email` `['has already been taken']`; other emails resolve a `User` named `Ann`.
- `simulate=error`: after `window.history.pushState({}, '', '/?simulate=error')`, `listProperties`, `getProperty`, `getWatchlist` and `login` reject with an `ApiError`.
- live: `pushFakeUpdate(u)` calls every subscriber with `u`; after unsubscribe, not called. With `scheduledUpdates: [{ afterMs: 1000, update }]` and fake timers, subscribing then advancing 1000 ms delivers `update`.

`src/test/setup.ts`: add `beforeEach(() => configureFakeApi({ delayMs: 0, scheduledUpdates: [] }))` and in `afterEach`: `resetFakeApi()`, `window.history.replaceState({}, '', '/')`, `vi.restoreAllMocks()`, `vi.useRealTimers()`.

- [ ] **Step 2: Run tests, expect FAIL** — Expected: modules not found.

- [ ] **Step 3: Implement** the types, labels, price helpers, 30 sample listings (Australian suburbs; rent prices roughly $350–$1,500/week, sale $350,000–$3,000,000; land has 0 rooms; `listed_at` spread over the last 90 days), and the fake. The fake reads `simulate` from `window.location.search` on each call; default delay 300 ms; default schedule: a price drop (new `discount_price` below the effective price) at 4 s and a status change to `under_offer` at 8 s, both on listings that appear on page 1 of the default sort. Each scheduled timer is cleared on unsubscribe. `getWatchlist` returns properties in the order they were added.

- [ ] **Step 4: Run the checks** — Expected: all pass.

- [ ] **Step 5: Commit** `feat: add sample data and fake API layer`

---

### Task 2: App shell, shared header, watchlist provider, not found

**Files:**
- Create: `src/components/Layout.tsx`, `src/components/SiteHeader.tsx`, `src/watchlist/WatchlistContext.tsx`, `src/components/LoadState.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/pages/NotFoundPage.tsx`, `src/pages/LoginPage.tsx` (drop its own header; keep the card), `src/pages/LoginPage.test.tsx` (logo link now comes from the header: render via `App`)
- Delete: `src/pages/HomePage.tsx`, `src/pages/PageShell.tsx`
- Create (placeholders replaced in later tasks): `src/pages/ExplorePage.tsx`, `PropertyDetailPage.tsx`, `WatchlistPage.tsx`, `RegisterPage.tsx`, each an `h1` only ("Explore properties", property placeholder, "Watchlist", "Create an account")

**Interfaces:**
- Consumes: `getWatchlist`, `addToWatchlist`, `removeFromWatchlist` from `src/api`.
- Produces: `useWatchlist(): { items: Property[]; count: number; isSaved(id: number): boolean; toggle(property: Property): Promise<void>; reload(): Promise<void>; status: 'loading' | 'ready' | 'error' }`, from `WatchlistProvider` (loads once on mount).
- Produces: `LoadState` exports `Loading({ label })` (role `status`), `ErrorMessage({ message, onRetry })` (role `alert` + "Try again" button).
- Produces routes: `/` Explore, `/properties/:id` detail, `/watchlist`, `/login`, `/register`, `*` not found, all under `Layout`.

- [ ] **Step 1: Write failing tests** in `src/App.test.tsx` (replace the stub-era tests; keep the `renderAt(path)` helper):
  - every page has a header with link `Landchecker` → `/`, `Explore` → `/`, `Watchlist` → `/watchlist`, `Log in` → `/login`, inside a `navigation` landmark.
  - the Watchlist link shows the count: after `await addToWatchlist(3)` before render, the link's text contains `1`.
  - `/` shows heading "Explore properties"; `/watchlist` "Watchlist"; `/register` "Create an account"; `/login` the login form (heading "Log in", Email field).
  - `/nope`, `/login/extra`, `/a/b/c` show "Page not found" and a link "Back to Explore" → `/`.
  - no `fetch` calls when rendering `/`.
  - `LoginPage.test.tsx` keeps its behaviour tests, rendering through `App` at `/login`.
- [ ] **Step 2: Run tests, expect FAIL.**
- [ ] **Step 3: Implement.** Header: the login page's dark `ink` bar, logo left, nav right; links white, current one marked (`NavLink`, `aria-current`); count as a small `brand` pill with dark text. Fits 320px (smaller logo and gaps on phones). `Layout` = header + `<main>` with `<Outlet />`. `App` wraps `<Routes>` in `WatchlistProvider`. Not found: centred message, "Back to Explore" link.
- [ ] **Step 4: Run the checks.**
- [ ] **Step 5: Commit** `feat: add shared header, layout route and watchlist provider`

---

### Task 3: Explore page

**Files:**
- Create: `src/explore/searchParams.ts`, `src/explore/searchParams.test.ts`, `src/components/FilterBar.tsx`, `src/components/PropertyCard.tsx`, `src/components/WatchlistToggle.tsx`, `src/components/PriceTag.tsx`, `src/components/Badges.tsx`, `src/components/Pagination.tsx`, `src/live/useLiveUpdates.ts`, `src/live/useLiveUpdates.test.ts`, `src/pages/ExplorePage.test.tsx`
- Modify: `src/pages/ExplorePage.tsx`

**Interfaces:**
- Consumes: `listProperties`, `subscribeToPropertyUpdates`, `useWatchlist`, `Loading`, `ErrorMessage`, price and label helpers.
- Produces: `parseExploreParams(params: URLSearchParams): { filters: Filters; sort: Sort; page: number }`; `buildExploreSearch(filters: Filters, sort: Sort, page: number): string` (leading `?`, omits defaults, `''` when all default).
- Produces: `useLiveUpdates(): Map<number, PropertyUpdate>` (latest per id, unsubscribes on unmount); `applyUpdate(p: Property, u?: PropertyUpdate): Property`; `describeUpdate(before: Property, u: PropertyUpdate): string | null` → `"Price dropped"` when the effective price falls, `"Price changed"` when it rises, `"Now under offer"` / `"Now sold"` / `"Now leased"` / `"Now available"` on status change (status wins if both).
- Produces: `PropertyCard({ property, update? })`, `WatchlistToggle({ property, variant: 'icon' | 'button' })` (accessible name "Add to watchlist" / "Remove from watchlist", `aria-pressed`), `PriceTag({ property })`, `StatusBadge`, `ListingTypeBadge`, `LiveBadge({ text })`, `Pagination({ page, totalPages, hrefFor(page) })`.

- [ ] **Step 1: Write failing tests.**
  - `searchParams.test.ts`: full round trip; `?rooms=abc&sort=bogus&listing_type=boat&property_type=castle&min_price=-5&page=-2` → `{ filters: {}, sort: 'newest', page: 1 }`; `buildExploreSearch({}, 'newest', 1)` is `''`.
  - `useLiveUpdates.test.ts`: `describeUpdate` cases above; `applyUpdate` merges only provided fields.
  - `ExplorePage.test.tsx` (render `App` at a path, await `findBy…`):
    - shows "Loading properties…" then 9 cards and "30 properties".
    - card shows title (link to `/properties/<id>`), effective price, struck original for a discounted listing, rooms, property type, listing type and status.
    - choosing Listing type "For rent" leaves only "For rent" cards and the router location's search becomes `?listing_type=rent` (the `renderAt` helper also renders a `LocationProbe` that prints `location.pathname + location.search` in an element with `data-testid="location"`); rendering at `/?listing_type=rent&page=2` shows page 2 of rentals.
    - min/max price applied via "Apply" filters on effective price; min above max shows "Min price must be less than max price." and no cards and no alert.
    - sort "Price: low to high" orders cards by effective price.
    - Pagination: "Next" goes to page 2; current page has `aria-current="page"`; `/?page=99` shows page 4.
    - no matches → "No properties match your filters." and a "Clear filters" button that restores 30.
    - `/?simulate=error` (also `pushState` it) → alert with "Try again".
    - clicking "Add to watchlist" on a card: it becomes "Remove from watchlist", the header count is 1, and the page is still Explore (heading "Explore properties").
    - `pushFakeUpdate({ id: <first card id>, status: 'under_offer', changed_at })` → that card shows "Now under offer" and status "Under offer"; an update for an id not on the page causes no error.
- [ ] **Step 2: Run tests, expect FAIL.**
- [ ] **Step 3: Implement.** Heading "Explore properties". Filter bar labels: "Listing type" (Any, For sale, For rent), "Property type" (Any, House, Apartment, Townhouse, Unit, Land), "Rooms" (Any, 1+…5+), "Min price", "Max price" (number inputs, Apply button), "Sort by" (Newest, Price: low to high, Price: high to low), "Clear filters". On phones the bar stacks. Results grid 1/2/3 columns. Card = white rounded box; the title link covers the card text; the toggle is a sibling button in the card's corner, not inside the link. Card links pass `state={{ from: '/' + location.search }}`. Live badge in `brand` with dark text.
- [ ] **Step 4: Run the checks.**
- [ ] **Step 5: Commit** `feat: build the explore page with filters, sort, pagination and live badges`

---

### Task 4: Property detail page

**Files:**
- Modify: `src/pages/PropertyDetailPage.tsx`
- Test: `src/pages/PropertyDetailPage.test.tsx`

**Interfaces:**
- Consumes: `getProperty`, `useLiveUpdates`, `applyUpdate`, `describeUpdate`, `WatchlistToggle` (`variant="button"`), `PriceTag`, badges, `Loading`, `ErrorMessage`, `NotFoundPage` content.

- [ ] **Step 1: Write failing tests:**
  - `/properties/3` shows loading, then heading = title of 3, the full address, effective price (and struck original if discounted), "Rooms", "Property type", "Listing type", "Status" with values, and the description.
  - watchlist button toggles "Add to watchlist" ↔ "Remove from watchlist" and the header count follows.
  - `/properties/999`, `/properties/abc`, `/properties/3/extra` show "Page not found".
  - `/properties/3?simulate=error` shows an alert with "Try again".
  - `pushFakeUpdate` for id 3 with a lower `discount_price` → "Price dropped" and the new price.
  - "Back to results" links to `/` by default, and to `/?listing_type=rent` when arriving from a card on that page.
- [ ] **Step 2: Run tests, expect FAIL.**
- [ ] **Step 3: Implement.** Non-numeric id → not found without calling the API. Layout: back link, title, address, price block with badges, facts list (`dl`), description, watchlist button; single column on phones, two on desktop.
- [ ] **Step 4: Run the checks.**
- [ ] **Step 5: Commit** `feat: build the property detail page`

---

### Task 5: Watchlist page

**Files:**
- Modify: `src/pages/WatchlistPage.tsx`
- Test: `src/pages/WatchlistPage.test.tsx`

**Interfaces:**
- Consumes: `useWatchlist` (calls `reload()` on mount), `useLiveUpdates`, `PropertyCard`, `Loading`, `ErrorMessage`.

- [ ] **Step 1: Write failing tests:**
  - empty → "No saved properties yet" and a "Browse properties" link to `/`.
  - after `addToWatchlist(3)` and `(5)`: two cards, each with "Remove from watchlist"; removing one leaves one and the header count is 1; removing the last shows the empty state.
  - `/watchlist?simulate=error` → alert with "Try again".
  - `pushFakeUpdate` for a saved id → its card shows the change badge.
- [ ] **Step 2: Run tests, expect FAIL.**
- [ ] **Step 3: Implement** with the same grid and cards as Explore; heading "Watchlist" with "(n saved)".
- [ ] **Step 4: Run the checks.**
- [ ] **Step 5: Commit** `feat: build the watchlist page`

---

### Task 6: Login and register forms

**Files:**
- Create: `src/components/AuthCard.tsx`, `src/pages/RegisterPage.test.tsx`
- Modify: `src/pages/LoginPage.tsx`, `src/pages/LoginPage.test.tsx`, `src/pages/RegisterPage.tsx`

**Interfaces:**
- Consumes: `login`, `register`, `ApiError`.
- Produces: `AuthCard({ title, children })` — the layout C white card centred on the page.

- [ ] **Step 1: Write failing tests** (replace the "static display" login tests; keep field, autocomplete and "Forgot password? does nothing" tests):
  - Login, empty submit → "Enter your email" and "Enter your password" under the fields, each field `aria-invalid="true"` and `aria-describedby` pointing at its message; `not-an-email` → "Enter a valid email address"; no `login` call (spy on the module).
  - Valid submit → button disabled and reads "Logging in…" while pending (use a non-zero delay via `configureFakeApi`), then success heading "You're logged in" with a "Browse properties" link to `/`.
  - Password `wrong` → alert "Invalid email or password"; form stays filled.
  - No `fetch`, URL unchanged on submit.
  - Register: fields Name, Email, Password (`autocomplete="new-password"`), Confirm password. Empty → "Enter your name", "Enter your email", "Enter a password"; 101-character name → "Name must be 100 characters or fewer"; 7-character password → "Password must be at least 8 characters"; mismatch → "Passwords do not match".
  - `taken@example.com` → "Email has already been taken" under Email.
  - Valid → "Creating account…" then heading "Account created" with "Browse properties".
  - Cross-links: login has "Register" → `/register`; register has "Log in" → `/login`.
- [ ] **Step 2: Run tests, expect FAIL.**
- [ ] **Step 3: Implement.** Uncontrolled-or-controlled is the builder's call; validation on submit; server field errors from `ApiError.details` map to "<Field> <message>" ("Email has already been taken"); other errors in one `role="alert"` box above the form. Success messages state that sign-in is a preview and not connected yet.
- [ ] **Step 4: Run the checks.**
- [ ] **Step 5: Commit** `feat: add working login and register forms on sample data`

---

### Task 7: Browser checks, production image, README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Dev browser checks** with the scratchpad checkers (`C:/Users/jayde/AppData/Local/Temp/claude/s/431861831942/scratchpad/checkers`): `shot.mjs` for `/`, `/?listing_type=rent&page=2`, `/properties/3`, `/watchlist`, `/login`, `/register`, `/nope` at `1280 800` and `320 640`. Expected: `overflowX` false everywhere, right `h1`. Read the PNGs: shared dark header, cards on the light page, badges legible, nothing clipped at 320px. Wait 9 s on `/` and confirm a live badge appears (extend a checker or screenshot after a delay). Confirm no network requests other than the app's own files (extend `login-check.mjs` style request logging).
- [ ] **Step 2: Production image**: build and run on 8080; direct loads of `/properties/3`, `/watchlist`, `/register` render their headings; `/a/b/c` styled not found. Stop the container.
- [ ] **Step 3: README**: replace the page list with the five pages, note that they run on sample data through `src/api` (swap point for the Rails API), and list the demo triggers (`wrong`, `taken@example.com`, `?simulate=error`).
- [ ] **Step 4: Final run** from clean: `docker compose down -v && docker compose up --build -d`, run the checks; leave the dev server running.
- [ ] **Step 5: Commit** `docs: describe the pages and demo triggers in the README`
