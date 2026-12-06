# Price slider (short design)

## Intent

Replace the two typed price boxes in the Explore filter bar with a sliding price range. The owner wants filtering by price to feel quicker and look less bare. The slider must reflect the current filters at all times.

## Decided by the owner

- The slider is always usable, including when Listing type is "Any". It is never greyed out.
- With no price set it covers every listing, so nothing is filtered out.
- Choosing For sale or For rent applies right away: the slider switches to that listing type's price scale.

## Approaches

1. **Two native range inputs stacked on one track (chosen).** Keyboard, touch and screen reader support come from the browser, and no new package is needed. Styling both thumbs takes some CSS.
2. **A slider library (for example rc-slider).** It works out of the box but adds a dependency and its own styling to override.
3. **A custom pointer-driven div slider.** It gives full control, but we would have to rebuild keyboard support and ARIA ourselves.

## Design (my calls, open to correction)

- **Scales:**
  - "Any" and For sale: $0 to $3M in $25k steps.
  - For rent: $0 to $2,000 a week in $50 steps.
- **Open-ended top:** the right end means "no maximum" and is shown as "$3M+" or "$2,000+ /wk". The left end means "no minimum".
- **Label:** a live label above the track, such as "$400k – $1.5M", "Any price", "Up to $800 /wk" or "$1M+".
- **When it applies:** results update when a handle is released (pointer up, or keyup for the arrow keys). They don't update on every pixel of a drag.
- **Address bar:** `min_price` and `max_price` stay in the address as they are today. An end left at its limit is dropped from the address.
- **Changing the listing type clears the price**, because the scales differ: $500 means a week's rent, not a sale price.
- **Keyboard and screen readers:** each handle is labelled "Minimum price" or "Maximum price", and its spoken value is the formatted price. The two handles can't cross.
- **Search button:** removed, because every control now applies on its own. The slider spans two columns of the filter bar on wide screens.
- **Look:** a pale track, an orange (#ff5e38) fill between the handles, and white handles with an orange ring plus the focus ring.
- **Hand-typed prices:** a price in the address that doesn't fall on a step (for example a hand-typed `?max_price=812345`) is still applied as typed. The handle snaps to the nearest step only when the user moves it.

## Left to the builder

The exact Tailwind classes for the track and thumbs, and how the label formats shortened amounts ($1.25M vs $1.3M).
