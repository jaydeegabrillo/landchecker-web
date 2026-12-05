# landchecker-web: white-and-orange redesign (design)

Date: 2026-12-06
Status: draft, awaiting owner approval
Size: medium change (restyle every page, header menu, placeholder art, a font)

## Intent and why

The owner finds the current pages too barebones and does not want black
backgrounds. The theme must stick strictly to white and orange, and the look
should follow https://cebugrandrealty.com/buy/ ("Featured Cebu properties for
sale"): white header, generous spacing, a tinted hero, big bold headings, and
photo-led rounded property cards with a large price. The approved mockup is
`assets/2026-12-06-redesign-explore-mockup.html`.

## Goals

- No black or dark backgrounds anywhere. Backgrounds are white or soft orange
  tints; orange is used for buttons, tags, badges, icons and accents. Body text
  stays a dark grey for readability (never a background).
- Header: white, logo on the left; on the right a **Properties** menu with two
  choices, **For sale** (`/?listing_type=sale`) and **For rent**
  (`/?listing_type=rent`); **Watchlist** with an orange count; **Log in** as an
  orange outlined pill.
- Explore page as in the mockup: tinted hero (big two-line heading, short text,
  "Properties for sale" / "Properties for rent" pill buttons, listing counts,
  orange line drawing with two floating chips), the filter bar as a white
  rounded card overlapping the hero's edge with a **Search** button, then a
  "Featured properties" section of rounded cards and round pagination, and a
  light-orange footer.
- Property cards: an orange-tinted picture panel with a line drawing of the
  property type (house, apartment, townhouse, unit, land) (owner chose option
  A: branded placeholder art), the For sale / For rent tag and any live badge
  on the panel, the heart on the panel; below, title, suburb, "Type · rooms",
  status, and a large bold price (original struck through when discounted).
- Detail, watchlist, login, register and not-found pages get the same font,
  white header, footer, rounded cards and orange pills.
- Everything that works today keeps working (filters, URL state, watchlist,
  live badges, forms, error states), and tests keep passing.

## Non-goals

- Real photos, maps, the reference's other sections (locations, process,
  newsletter, agents).
- Dark mode.
- Behaviour changes beyond the header menu and the button renames below.

## Anti-goals

- Orange text or white-on-orange that is hard to read.
- A menu that only works with a mouse.
- A layout that breaks or scrolls sideways on a 320px phone.

## Approaches considered

Card pictures (owner chose **A**):

| | How | Trade-off |
|---|---|---|
| **A (chosen)** | Branded placeholder art per property type | Keeps the photo-led layout, offline, no one else's photos; real image URLs drop in later |
| B | Bundled stock photos | Closest to the reference; sourcing and licence work, fake listings look real |
| C | No picture area | Simplest; stays barebones |

## Decisions

Decided with the owner: white and orange only; the Properties menu with For
sale and For rent; the reference's look; placeholder art (A); the mockup.

My calls (owner can overrule):
- **Colours:** accent orange `#ff5e38` (borders, icons, art, underlines,
  focus); deeper orange `#c8421f` for solid buttons and tags carrying white
  text, and for orange text, because white on `#ff5e38` is only about 3:1 and
  hard to read at small sizes (`#c8421f` is about 4.9:1). Tints `#fff5f1` and
  `#ffe9e1`, borders `#f1e4de`, text `#2a2626`, secondary text `#6f6866`.
- **Font:** Outfit (the reference's geometric sans), bundled with the app via
  the `@fontsource-variable/outfit` package, so nothing loads from Google. One
  new dependency.
- **Properties menu:** a button that opens a small menu; works with keyboard
  (Enter/Space opens, Escape closes, Tab moves through), closes on choosing an
  item or clicking elsewhere; marked current on the explore page. The logo
  still links to `/` (all properties).
- **Hero counts** (listings, for sale, for rent) come from the fake API like
  everything else.
- **Section heading:** "Featured properties" with no filters; "Properties for
  sale" / "Properties for rent" when only the listing type is set; "Search
  results" otherwise. A count line under it ("Showing 1–9 of 30").
- **Renames:** the filter bar's Apply becomes **Search**; Clear filters moves
  to an outlined pill beside the section heading (and stays in the empty
  state).
- **Status** shows on every card as a small orange-tinted chip, including
  "Available" (the mockup hid it; the earlier spec shows status on cards).
- **Detail page:** a large picture panel at the top with the same art, the
  price card beside the details; same tags and live badge.
- **Footer:** light orange tint with the logo and "Sample data preview".

## Done means

- No element has a black or dark background (checked in the browser on every
  page).
- The header menu opens, works by keyboard, and its items lead to the filtered
  explore page.
- Every page matches the mockup's style at 1280px, and nothing scrolls
  sideways at 320px.
- Lint, format, tests and build pass in Docker; the production image serves
  every page with the bundled font.

## Left to the builder

Exact spacing, sizes, shadows, the drawings themselves, hero wording, and the
detail page's arrangement within the style.
