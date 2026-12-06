# landchecker-web

The customer-facing frontend for Landchecker: search property listings (for sale or for rent) and save favourites to a watchlist. It is a Vite + React + TypeScript app that talks to the Rails API in `landchecker-api`.

## Pages

| Address               | Page                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | Home: a quick search (buy or rent, property type), browse by property type, the latest listings and how it works. An old filtered home address such as `/?listing_type=sale` opens the listings page.                                                                                                                                                                         |
| `/properties`         | Listings: filters in a left sidebar (listing type, property type, bedrooms and price, using the discount price when there is one), sort, and infinite scroll: the next 9 load as you near the end, and Back returns you to the same place. On small screens the filters open from a Filters button. Filters live in the address, so refresh, Back and shared links keep them. |
| `/properties/:id`     | Property details, with add/remove from the watchlist and a link back to where you came from                                                                                                                                                                                                                                                                                   |
| `/watchlist`          | Your saved properties (needs a login), with remove and an empty state                                                                                                                                                                                                                                                                                                         |
| `/login`, `/register` | Log in and sign up with the API, with validation, loading, error and rate-limit messages                                                                                                                                                                                                                                                                                      |
| `/account`            | Your account: change your name, email or password, log out, or delete the account                                                                                                                                                                                                                                                                                             |
| anything else         | Page not found (also for an unknown property id)                                                                                                                                                                                                                                                                                                                              |

### Where the data comes from

Everything comes from landchecker-api. Screens import only from `src/api`.

- **Listings** (`src/api/propertiesApi.ts`): `GET /properties` with the filters and sort, 9 at a time as you scroll, and `GET /properties/:id`. Cards show each listing's first photo, and the details page has every photo with thumbnails. A listing without photos shows an orange line drawing of its property type. Searches already run (with every page loaded) are remembered in memory for 5 minutes, so switching back to an earlier filter combination shows it at once without calling the API (`src/explore/useInfiniteProperties.ts`). The API caches searches in Redis too.
- **Accounts** (`src/api/authApi.ts`): sign up, log in and out, and the account page. The token is kept in the browser's local storage for its 24 hours, so a reload keeps you logged in.
- **Watchlist**: `/watchlist_items`, kept with your account, so it needs a login. Logged out, the heart sends you to log in and back, and `/watchlist` asks you to log in.
- **Live updates** come over the API's `/cable` websocket:
  - `PropertyUpdatesChannel` (public, logged in or not): when a listing's price, discount or status changes, its card and details show "Price dropped", "Now under offer" and so on.
  - `UserChannel` (while logged in): saves and removes made in another tab or device appear here. If you log out or change your password elsewhere, or the account is deleted, this tab logs out too.

To try it, run the API's seeds and log in as `jane@example.com` with the password `password123`. She already has three saved properties. To see a live update, log in as `john@example.com` (same password, the agent who listed most samples) in Swagger at http://localhost:3000/api-docs and `PATCH /properties/{id}` with a new `discount_price`.

To see the error states:

- Log in with a wrong password: "Invalid email or password". Six tries for one email within 3 minutes shows the rate-limit message.
- Sign up with an email that already has an account: "Email has already been taken".
- Stop the API: logging in says "Can't reach the server", and listings, details and the watchlist show "Try again".

### Look

White and orange only, with no dark backgrounds. The colours live in the `@theme` block in `src/index.css`. The Outfit font is bundled with the app (`@fontsource-variable/outfit`), so no font requests go to Google.

## Prerequisites

Docker with Compose. You do not need Node installed.

## Quick start

```bash
docker compose up --build
```

Start landchecker-api as well (see its README). The app gets all its data from it on http://localhost:3000.

Open http://localhost:5173. Editing a file in `src/` updates the browser without a restart. File polling is on, so this also works on Windows.

Stop with Ctrl+C, or run `docker compose down`.

## Configuration

The API address is one variable, `VITE_API_URL`. It defaults to `http://localhost:3000`. To change it, copy the example file and edit it:

```bash
cp .env.example .env
docker compose restart web
```

`.env` is optional and git-ignored. An empty or missing value falls back to the default, and trailing slashes are removed.

## Everyday commands

Run these in the container. Add `-T` (`docker compose run --rm -T web ...`) when there is no terminal, for example in CI.

| Task             | Command                                            |
| ---------------- | -------------------------------------------------- |
| Lint             | `docker compose run --rm web npm run lint`         |
| Test             | `docker compose run --rm web npm run test`         |
| Check formatting | `docker compose run --rm web npm run format:check` |
| Format           | `docker compose run --rm web npm run format`       |
| Build            | `docker compose run --rm web npm run build`        |

Linting uses oxlint (the Vite template's linter), formatting uses Prettier, and tests use Vitest with React Testing Library. Styling uses Tailwind CSS (the brand colours are in `src/index.css`), and routing uses React Router.

## Adding or updating dependencies

`node_modules` lives in a Docker volume so that your host files never shadow it. Rebuilding the image does not refresh that volume, so:

- To add a package, run `docker compose run --rm web npm install <package>`. This updates `package.json` and `package-lock.json` in your working copy and installs into the volume.
- Install packages through the container as shown, not with npm on the host, so the lockfile keeps the Linux packages the Docker images need. If your editor needs type information on the host, run `npm ci` there: it installs from the lockfile and never rewrites it.
- After pulling changes that touch `package.json` or `package-lock.json`, reset the volume: `docker compose down -v`, then `docker compose up --build`.

## Production image

```bash
docker build --target prod --build-arg VITE_API_URL=https://api.example.com -t landchecker-web .
docker run --rm -p 8080:80 landchecker-web
```

Vite embeds `VITE_API_URL` when it builds, so build the image once per API address. The image serves the app with nginx. Any path that is not a file returns `index.html`, so client-side routes work on a direct load, while a missing file under `/assets/` returns 404.

## Connecting to the API

The browser calls the API directly, so `landchecker-api` has to allow this app's origin. It already does: its `config/initializers/cors.rb` allows `http://localhost:5173` by default, and other addresses can be added with `CORS_ORIGINS` (comma separated). Nothing in this repo changes the API.
