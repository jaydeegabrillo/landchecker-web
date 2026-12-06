# landchecker-web

The customer-facing frontend for Landchecker: search property listings (for sale or for rent) and save favourites to a watchlist. It is a Vite + React + TypeScript app that talks to the Rails API in `landchecker-api`.

## Pages

| Address               | Page                                                                                                                                                                                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | Home: a quick search (buy or rent, property type), browse by property type, the latest listings and how it works. An old filtered home address such as `/?listing_type=sale` opens the listings page.                                                                                              |
| `/properties`         | Listings: filters in a left sidebar (listing type, property type, rooms and price, using the discount price when there is one), sort, and page through results. On small screens the filters open from a Filters button. Filters live in the address, so refresh, Back and shared links keep them. |
| `/properties/:id`     | Property details, with add/remove from the watchlist and a link back to where you came from                                                                                                                                                                                                        |
| `/watchlist`          | Saved properties, with remove and an empty state                                                                                                                                                                                                                                                   |
| `/login`, `/register` | Log in and sign up with the API, with validation, loading, error and rate-limit messages                                                                                                                                                                                                           |
| `/account`            | Your account: change your name, email or password, log out, or delete the account                                                                                                                                                                                                                  |
| anything else         | Page not found (also for an unknown property id)                                                                                                                                                                                                                                                   |

### What is real and what is sample data

Accounts use landchecker-api (`src/api/authApi.ts`): signing up, logging in and out, and the account page. The token is kept in the browser's local storage for its 24 hours, so a reload keeps you logged in. While you're logged in, the app holds the API's `/cable` websocket open on `UserChannel`. If you log out or change your password in another tab or device, or the account is deleted, this tab logs out too.

The API has no property or watchlist endpoints yet, so Explore, property details, the watchlist and live price updates still run on sample data through a fake in `src/api/fakeApi.ts`. Screens import only from `src/api`, so each of those switches over there when its endpoint exists. Nothing in the sample data is kept after a reload, so the watchlist starts empty again.

A few seconds after a page opens, the fake sends two live updates (a price drop and a status change), so the "Price dropped" and "Now under offer" badges can be seen.

To see the error states:

- Log in with a wrong password: "Invalid email or password". Six tries for one email within 3 minutes shows the rate-limit message.
- Sign up with an email that already has an account: "Email has already been taken".
- Stop the API and log in: "Can't reach the server".
- Add `?simulate=error` to a sample-data page's address (for example http://localhost:5173/properties?simulate=error): the page's data fails to load and shows "Try again".

### Look

White and orange only, with no dark backgrounds. The colours live in the `@theme` block in `src/index.css`. The Outfit font is bundled with the app (`@fontsource-variable/outfit`), so no font requests go to Google. Until there are real photos, cards show orange line drawings for each property type.

## Prerequisites

Docker with Compose. You do not need Node installed.

## Quick start

```bash
docker compose up --build
```

Start landchecker-api as well (see its README) so that signing up and logging in work. It runs on http://localhost:3000.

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

The browser calls the API directly, so `landchecker-api` has to allow this app's origin. Its `feature/users-auth` branch already does: `config/initializers/cors.rb` allows `http://localhost:5173` by default, and other addresses can be added with `CORS_ORIGINS` (comma separated). Nothing in this repo changes the API.
