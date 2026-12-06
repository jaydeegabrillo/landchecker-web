# landchecker-web: React + Docker environment (design)

Date: 2026-12-05
Status: approved (2026-12-05)
Size: small change (environment scaffold only)

## Intent and why

`landchecker-web` is the customer-facing frontend for a property listings
product: people search listings (for sale or for rent) and save favourites to a
watchlist. It is a separate repo from the backend, `landchecker-api` (Rails).

This change sets up the React development environment, in Docker, so that
feature work can start. The owner wants to develop with only Docker needed and
to have a production image ready for later deployment (the API repo already has
a `.kamal` folder, so container deploys are likely).

## Goals

- `docker compose up` starts a Vite + React + TypeScript dev server with hot
  reload at http://localhost:5173, on Windows as well.
- One Dockerfile with a `dev` stage and a production stage (static build served
  by nginx).
- Lint, format and test tooling in place and working.
- The API address is configured through one environment variable.
- A README explaining how to run it.

## Non-goals

- No search, listing, or watchlist features, and no routing, data-fetching or
  UI libraries until a feature needs them.
- No changes to `landchecker-api`.
- No deployment wiring (Kamal config, CI, registry).
- No server-side rendering or pre-rendering yet.

## Anti-goals

- A setup that works only when Node is installed on the host.
- A hot reload that silently doesn't work on Windows.
- Anything that ties the frontend to the API's deployment details.

## Constraints

- Separate repos: the web repo owns its own Docker files and does not depend on
  the API repo's compose file.
- Host has Node 24, npm 11, Docker 29, Compose v5.
- The API runs on port 3000, so the web dev server uses 5173.
- The API's CORS is currently off. Enabling it is the API owner's job (see
  "API connection").
- Vite embeds `VITE_*` variables when it builds. The production image therefore
  needs the API address at build time.

## Approaches considered

| | Description | Trade-off |
|---|---|---|
| A | Dev container only | Simplest, but a production image becomes a separate job later |
| **B (chosen)** | Dev and production stages in one Dockerfile | A few extra files now; ready for container deploys |

Also considered and dropped: a Vite dev proxy to the API. The owner will handle
the connection from the API side (CORS), so the frontend calls the API directly.

## Decisions

Decided with the owner:
- Vite for the build tool.
- Option B (dev and production stages).
- Frontend and backend stay in separate repos; API connectivity is handled on
  the API side.
- A `.gitignore` is part of this change (owner request on approval). It covers
  `node_modules`, `dist`, `coverage`, `.env` (but not `.env.example`), logs, and
  common editor and OS files. Exact entries are the builder's call.

My calls (not yet agreed, owner can overrule):
- React and TypeScript, from the official `react-ts` Vite template.
- Node 24 on Alpine as the base image, matching the host.
- npm as package manager (it is already installed, and its lockfile is the
  default).
- ESLint (from the template), Prettier, and Vitest with React Testing Library.
- Dev stage: source bind-mounted, `node_modules` kept in a container volume so
  host files do not shadow it, Vite bound to `0.0.0.0`, file polling enabled
  for Windows.
- Production stage: multi-stage build (`npm ci` and `vite build`), then nginx
  serving `dist/` with a single-page-app fallback to `index.html`.
- `VITE_API_URL` read from `.env` (copied from `.env.example`), default
  `http://localhost:3000`. Passed to the production build as a build argument.
- The starter page shows the app name and the configured API URL, plus one
  passing test. It makes no API call.
- Scaffold with the host's Node once to generate the lockfile. After that,
  everything runs in Docker.
- The existing empty `README.md` is replaced with run instructions.

## API connection (for the API owner)

The browser calls the API directly, so `landchecker-api` must allow the web
origin. In that repo: uncomment `gem "rack-cors"` in the Gemfile and the block
in `config/initializers/cors.rb`, with `origins "http://localhost:5173"` for
development. This is noted in the web README. This change does not touch the
API repo.

## Planned files

```
landchecker-web/
├── Dockerfile            # dev stage + build stage + production (nginx) stage
├── docker-compose.yaml   # dev stage, port 5173, hot reload
├── .dockerignore
├── .env.example          # VITE_API_URL=http://localhost:3000
├── .gitignore            # node_modules, dist, coverage, .env (keep .env.example),
│                         #   logs, editor and OS files
├── nginx.conf            # SPA fallback, production only
├── vite.config.ts        # host 0.0.0.0, polling, Vitest config
├── package.json / package-lock.json
├── README.md
└── src/                  # starter app + one passing test
```

## Done means

- `docker compose up --build` serves the starter page at http://localhost:5173,
  and editing a file in `src/` updates the browser without a manual restart.
- `npm run lint`, `npm run test` and `npm run build` pass, run inside the
  container.
- `docker build --target prod` succeeds, and the resulting image serves the
  page, including a direct load of a non-root path, through nginx.

## Left to the builder

Exact package versions, ESLint and Prettier rule details, nginx caching and
gzip settings, container healthcheck, and file layout inside `src/`.

## Implementation notes

- 2026-12-05, linter: the "ESLint (from the template)" call no longer matches
  the template. create-vite 9.4.0's `react-ts` template ships oxlint with
  TypeScript 7, and typescript-eslint only supports TypeScript below 6.1. The
  build keeps the template's oxlint (`npm run lint`). Prettier is unchanged.
