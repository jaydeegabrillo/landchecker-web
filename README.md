# landchecker-web

The customer-facing frontend for Landchecker: search property listings (for sale or for rent) and save favourites to a watchlist. It is a Vite + React + TypeScript app that talks to the Rails API in `landchecker-api`.

The app has three pages so far: `/` (a home placeholder), `/login` (a static login form: signing in does nothing yet, because the login backend is still in development) and a "Page not found" page for any other URL.

## Prerequisites

Docker with Compose. You do not need Node installed.

## Quick start

```bash
docker compose up --build
```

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

The browser calls the API directly, so `landchecker-api` has to allow this app's origin. In that repo, uncomment `gem "rack-cors"` in the `Gemfile` (then run `bundle install`) and the block in `config/initializers/cors.rb`, with `origins "http://localhost:5173"` for development. Nothing in this repo changes the API.
