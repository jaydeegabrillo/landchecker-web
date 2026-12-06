# Price Slider Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Min/Max price boxes in the Explore filter bar with a two-handle price slider whose scale follows the listing type.

**Architecture:** Pure scale and label helpers go in `src/lib/priceRange.ts`. A `PriceRange` component stacks two native `<input type="range">` on one styled track. It keeps the dragged values in local state and reports them on release. `FilterBar` drops its form submit and Search button, and clears the price when the listing type changes.

**Tech Stack:** React 19, TypeScript, Tailwind 4, Vitest and RTL. Commands run in Docker: `docker compose run --rm -T web npm run <test|lint|format:check|build>`.

**Spec:** `docs/superpowers/specs/2026-12-06-price-slider-design.md`

## Global Constraints

- **Scales:**
  - "Any" or sale: max 3000000, step 25000.
  - Rent: max 2000, step 50.
  - Minimum 0 for both.
- **Ends mean no limit.** A min of 0 drops `min_price`. A max at the scale max drops `max_price`.
- **Address params unchanged:** `min_price` and `max_price`, the same as today.
- **Colours:** white and orange only. The fill uses `brand` (#ff5e38) and the focus ring uses `focusRing`.
- **No new dependencies.**

## Review Focus

- **A URL value off the scale or off a step** (for example `?max_price=5000000` or `812345`): it is applied as typed, the handle sits clamped at the nearest point, and the label shows the real number. The test goes in Task 2.
- **min > max from the URL:** the existing "Min price must be less than max price." message still shows, and the slider doesn't crash. This is covered by the existing test, which must stay green.
- **Handles crossing:** dragging the min past the max stops at the max, and the same the other way. The test goes in Task 2.
- **Back/Forward or a link changes the URL:** the handles move to match. The test goes in Task 2: it navigates with the Properties menu.
- **Keyboard:** an arrow key, then keyup, applies the change. The test goes in Task 2.

---

### Task 1: Scale and label helpers

**Files:**
- Create: `src/lib/priceRange.ts`
- Test: `src/lib/priceRange.test.ts`

**Interfaces:**
- Produces:
  - `type PriceScale = { max: number; step: number; suffix: string }`
  - `priceScale(listingType?: ListingType): PriceScale`. Rent gives `{2000, 50, ' /wk'}`. Anything else gives `{3000000, 25000, ''}`.
  - `shortPrice(amount: number): string`. Examples: 400000 → `$400k`, 1500000 → `$1.5M`, 1250000 → `$1.25M`, 3000000 → `$3M`, 800 → `$800`, 2000 → `$2,000`, 812345 → `$812k`.
  - `rangeLabel(min: number | undefined, max: number | undefined, scale: PriceScale): string`
  - `toPriceFilter(min: number, max: number, scale: PriceScale): { min_price?: number; max_price?: number }`

- [ ] **Step 1: Write failing tests.** Use `it.each` with the `shortPrice` cases above, plus:
  - `rangeLabel(undefined, undefined, sale)` gives `'Any price'`
  - `rangeLabel(400000, 1500000, sale)` gives `'$400k – $1.5M'`
  - `rangeLabel(1000000, undefined, sale)` gives `'$1M+'`
  - `rangeLabel(undefined, 800, rent)` gives `'Up to $800 /wk'`
  - `rangeLabel(400, 800, rent)` gives `'$400 – $800 /wk'`
  - `toPriceFilter(0, 3000000, sale)` gives `{}`
  - `toPriceFilter(25000, 3000000, sale)` gives `{ min_price: 25000 }`
  - `toPriceFilter(0, 800, rent)` gives `{ max_price: 800 }`
  - `priceScale()`, `priceScale('sale')` and `priceScale('rent')` give the values above.
- [ ] **Step 2: Run** `docker compose run --rm -T web npx vitest run src/lib/priceRange.test.ts`. Expected: it FAILS because the module is missing.
- [ ] **Step 3: Implement.** In `shortPrice`, use k below 1M with 0 decimals, and M from 1M up with at most 2 decimals and trailing zeros trimmed. Below 10000, use the plain AUD format from `lib/price.ts`.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** with the message `feat: price scale and label helpers for the slider`.

### Task 2: PriceRange slider in the filter bar

**Files:**
- Create: `src/components/PriceRange.tsx`
- Modify: `src/components/FilterBar.tsx` (remove the price inputs, form submit and Search button), `src/index.css` (thumb and track styles)
- Test: `src/pages/ExplorePage.test.tsx` (replace the tests at lines 132–154 and 284–295)

**Interfaces:**
- Consumes: the Task 1 helpers.
- Produces: `PriceRange({ listingType?, min?, max?, onCommit: (r: {min_price?: number; max_price?: number}) => void })`.
  - It renders a `role="group"` labelled "Price" containing a visible live label (`rangeLabel`) and two range inputs.
  - The inputs have `aria-label` "Minimum price" and "Maximum price", and `aria-valuetext` set to the formatted full price, for example `$400,000`. When a handle sits at the scale max with no URL max, its valuetext is "No maximum"; the min handle at 0 with no URL min gives "No minimum".

- [ ] **Step 1: Write failing tests** in `ExplorePage.test.tsx`, in the Explore describe block:
  - **"applies a price range from the slider on release":**
    - Render `/`.
    - Change "Minimum price" to `2000000` and fire `pointerUp`.
    - Change "Maximum price" to `2200000` and fire `pointerUp`.
    - Check the location is `/?min_price=2000000&max_price=2200000`, and keep the existing card and price assertions, including the terrace.
    - **"shows the chosen range above the slider":** after the min change and before release, the group "Price" has the text `$2M+` and the location is still `/`.
  - **"uses the rent scale for rentals":** at `/?listing_type=rent`, "Maximum price" has `max="2000"` and `step="50"`. At `/`, it has `max="3000000"`.
  - **"clears the price when the listing type changes":** start at `/?min_price=500000`, change Listing type to rent, and check the location is `/?listing_type=rent`.
  - **"keeps the handles from crossing":** at `/?min_price=1000000&max_price=1500000`, change "Minimum price" to `2000000`. Its value is `1500000`.
  - **"applies with the keyboard":** change "Maximum price" to `1000000`, fire `keyUp` with `{key: 'ArrowLeft'}`, and check the location is `/?max_price=1000000`.
    - **"follows the address when it changes":** render `/?max_price=1000000`, open the Properties menu and click "For sale". "Maximum price" then has value `3000000` and the label reads `Any price`.
  - **"applies an off-scale price from the address as typed":** at `/?max_price=5000000`, the label reads `Up to $5M` and "Maximum price" has value `3000000`.
  - **Removals:** delete the old "applies a price range on the effective price" and "keeps a typed but unapplied price" tests. Make sure nothing else references the `Search` button.
- [ ] **Step 2: Run** `docker compose run --rm -T web npx vitest run src/pages/ExplorePage.test.tsx`. Expected: the new tests FAIL because there are no "Minimum price" sliders.
- [ ] **Step 3: Implement `PriceRange`:**
  - Local state `[lo, hi]` starts from the props. Reset it when the props or the listing type change (a `key` on the component from FilterBar is fine).
  - Clamp crossing in `onChange`.
  - Call `onCommit(toPriceFilter(lo, hi, scale))` on `pointerUp` and `keyUp` of either input.
  - Track: a pale `bg-tint-2` bar, with a `bg-brand` fill positioned by percentage.
  - Inputs: absolutely stacked, `pointer-events-none` on the input with `pointer-events-auto` on the thumb, using CSS in `index.css` for `::-webkit-slider-thumb` and `::-moz-range-thumb` (white, 20px, a 2px #ff5e38 ring).
- [ ] **Step 4: Update FilterBar.**
  - Remove the form `onSubmit`, `applyPrices`, `toNumber`, both price labels and the Search button.
  - Keep `aria-label="Filters"` on the root.
  - The listing-type `set` also deletes `min_price` and `max_price`.
  - Add `<PriceRange key={listingType + min + max} …/>` spanning `sm:col-span-2 lg:col-span-2`, with the grid changed to `lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,2fr)]`, giving 4 selects plus the slider. Choose the final classes by eye.
- [ ] **Step 5: Run** the full suite, lint, format:check and build. Expected: everything passes.
- [ ] **Step 6: Check the real app by eye.** Take screenshots at 1280, 768 and 375 wide using `checkers/shot.mjs`, and run `checkers/dark-bg.mjs` on `/`. Expected: no dark backgrounds, no sideways scrolling, and the handles visible and orange.
- [ ] **Step 7: Commit** with the message `feat: sliding price range in the filter bar`.
