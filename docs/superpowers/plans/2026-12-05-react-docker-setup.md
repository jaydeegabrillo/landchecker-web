# landchecker-web React + Docker Environment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Vite + React + TypeScript app in `landchecker-web` that runs with hot reload through `docker compose up`, and builds a production nginx image from the same Dockerfile.

**Architecture:** Scaffold the official `react-ts` Vite template once with the host's Node to produce the lockfile; after that everything runs in Docker. One Dockerfile has three stages: `dev` (compose target), `build`, `prod` (nginx). The API address lives in one place, `src/config.ts`, fed by `VITE_API_URL`.

**Tech Stack:** Vite, React, TypeScript, ESLint, Prettier, Vitest + React Testing Library (jsdom), Node 24 Alpine, nginx, Docker Compose.

**Spec:** `docs/superpowers/specs/2026-12-05-react-docker-setup-design.md`

All commands run in Git Bash from the repo root (`landchecker-web/`).

## Global Constraints

- Dev server: Vite + React + TypeScript with hot reload at http://localhost:5173, on Windows as well.
- After the one-time scaffold, only Docker is needed on the host (host has Node 24, npm 11, Docker 29, Compose v5).
- One Dockerfile with a `dev` stage and a production stage (static build served by nginx).
- Base image: Node 24 on Alpine. Package manager: npm; `package-lock.json` is committed.
- API address through one variable, `VITE_API_URL`, read from `.env` (copied from `.env.example`), default `http://localhost:3000`. Vite embeds `VITE_*` at build time, so the production build takes it as a build argument.
- The web repo owns its Docker files and does not depend on the API repo's compose file. No changes to `landchecker-api`.
- No routing, data-fetching or UI libraries; no search/listing/watchlist features; no deployment wiring (Kamal, CI, registry); no SSR.
- Starter page shows the app name and the configured API URL, has one passing test, and makes no API call.
- Dev stage: source bind-mounted, `node_modules` in a container volume, Vite bound to `0.0.0.0`, file polling enabled.
- Production stage: multi-stage (`npm ci` and `vite build`), then nginx serving `dist/` with a single-page-app fallback to `index.html`.
- The empty `README.md` is replaced with run instructions, including the CORS note for the API owner.

## Review Focus

1. `VITE_API_URL` unset, empty, or whitespace-only: show the default `http://localhost:3000`, not a blank value. (Task 2)
2. `VITE_API_URL` with trailing slash(es): strip them so `${apiUrl}/path` never has `//`. (Task 2)
3. Fresh clone with no `.env` file: `docker compose up` still starts and shows the default. (Task 3)
4. Dependency added or changed after the first `up`: the `node_modules` volume goes stale; the README procedure must actually work. (Task 5)
5. Production: an unknown page path serves `index.html`, but a missing file under `/assets/` returns 404, not HTML pretending to be JS. (Task 4)

## Plan calls beyond the spec

Small additions, easy to strike on review:
- `.gitattributes` with `* text=auto eol=lf`. This machine uses `autocrlf`, which would give fresh checkouts CRLF files and make `prettier --check` fail.
- `.dockerignore` excludes `.env`, so the `VITE_API_URL` build argument is the only source for the production build.
- `strictPort: true` on the dev server, so a busy port fails loudly instead of Vite silently moving off the mapped port.
- The starter page heading is "Landchecker".
- `npm run test` runs once (`vitest run`) so it can pass in a container; `test:watch` is the watching variant.

## File Structure

| File | Responsibility |
|---|---|
| `.gitignore`, `.gitattributes` | Keep generated and local files out of git; LF line endings |
| `.dockerignore` | Keep host `node_modules`, `dist`, `.git`, `.env`, `docs` out of image builds |
| `.env.example` | Documents `VITE_API_URL` |
| `Dockerfile` | `dev`, `build`, `prod` stages |
| `docker-compose.yaml` | One service, `web`, on the `dev` stage |
| `nginx.conf` | SPA fallback for the `prod` stage |
| `vite.config.ts` | Dev server settings and Vitest settings |
| `src/config.ts` | The only reader of `VITE_API_URL` |
| `src/App.tsx`, `src/main.tsx`, `src/index.css` | Starter page |
| `src/config.test.ts`, `src/App.test.tsx`, `src/test/setup.ts` | Tests and test setup |
| `.prettierrc`, `.prettierignore`, `eslint.config.js` | Format and lint rules |
| `README.md` | How to run it |

---

### Task 1: Scaffold, `.gitignore`, lint and format baseline

**Files:**
- Create: `.gitignore`, `.gitattributes`, `.prettierrc`, `.prettierignore`, and the Vite `react-ts` template files (`package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `src/`, `public/`)
- Modify: `package.json` (name, scripts), `eslint.config.js`

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `lint`, `format`, `format:check` (Task 2 adds `test`, `test:watch`); committed `package-lock.json` that `npm ci` accepts on Alpine.

- [ ] **Step 1: Create `.gitignore` and `.gitattributes`**

`.gitignore` must cover: `node_modules`, `dist`, `coverage`, `.env`, `.env.*` with `!.env.example`, `*.log`, `*.tsbuildinfo`, `.vscode/`, `.idea/`, `.DS_Store`, `Thumbs.db`. `.gitattributes` is the single line `* text=auto eol=lf`.

- [ ] **Step 2: Verify the ignore rules**

Run: `git check-ignore node_modules dist coverage .env`
Expected: prints all four paths.
Run: `git check-ignore -v .env.example`
Expected: prints nothing (exit code 1), so `.env.example` stays trackable.

- [ ] **Step 3: Commit**

```bash
git add .gitignore .gitattributes
git commit -m "chore: add .gitignore and .gitattributes"
```

- [ ] **Step 4: Scaffold the template**

The repo root is not empty, so scaffold elsewhere: `npm create vite@latest <scratch-dir>/scaffold -- --template react-ts` (decline any experimental-bundler or "install and start now" prompt; stock Vite only). Copy everything from `scaffold/` into the repo root except `node_modules`, `README.md`, and `.gitignore` (ours stays). Set `"name": "landchecker-web"` in `package.json`.

- [ ] **Step 5: Generate the lockfile from a clean state**

Make sure the repo has no `node_modules`, then run `npm install`. Generating the lockfile with no existing `node_modules` is what makes it list every platform's native build binaries, which Alpine's `npm ci` needs.
Run: `grep -c "linux-x64-musl" package-lock.json; grep -c "linux-arm64-musl" package-lock.json`
Expected: both counts are at least 1. If either is 0, delete `node_modules` and `package-lock.json` and repeat this step.

- [ ] **Step 6: Add Prettier**

`npm install -D prettier eslint-config-prettier`. `.prettierrc` is `{ "semi": false, "singleQuote": true }` (matches the template's style). `.prettierignore` lists `dist`, `node_modules`, `coverage`, `package-lock.json`. Add `eslint-config-prettier` as the last entry of the ESLint config. Add scripts `"format": "prettier --write ."` and `"format:check": "prettier --check ."`. Run `npm run format` once to normalise template files.

- [ ] **Step 7: Verify the baseline**

Run: `npm run lint && npm run format:check && npm run build`
Expected: all exit 0.
Run: `git status --short`
Expected: no `node_modules/` or `dist/` entries.
Run: `git ls-files --eol | grep -c crlf`
Expected: `0`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TypeScript app with Prettier and ESLint"
```

---

### Task 2: Config module, starter page, and tests

**Files:**
- Create: `src/config.ts`, `src/config.test.ts`, `src/App.test.tsx`, `src/test/setup.ts`
- Modify: `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html` (title "Landchecker"; drop the favicon link if its file is deleted), `vite.config.ts`, `package.json`
- Delete: template demo files (counter code, `src/App.css`, `src/assets/`, unused `public/` logos)

**Interfaces:**
- Produces: `src/config.ts` exports `DEFAULT_API_URL: string` (`'http://localhost:3000'`), `normalizeApiUrl(raw: string | undefined): string`, and `apiUrl: string` (equal to `normalizeApiUrl(import.meta.env.VITE_API_URL)`). `src/App.tsx` default-exports the `App` component. Scripts `test` (`vitest run`) and `test:watch` (`vitest`).

- [ ] **Step 1: Install and configure the test tooling**

`npm install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom`. In `vite.config.ts`, import `defineConfig` from `vitest/config` and add `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' }`. `src/test/setup.ts` imports `@testing-library/jest-dom/vitest` and registers `afterEach(cleanup)` (cleanup from `@testing-library/react`, `afterEach` imported from `vitest`; no `globals`, so RTL's automatic cleanup does not run on its own). Add the two scripts.

- [ ] **Step 2: Write the failing tests**

`src/config.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { DEFAULT_API_URL, normalizeApiUrl } from './config'

describe('normalizeApiUrl', () => {
  it('uses the default when unset', () => {
    expect(normalizeApiUrl(undefined)).toBe('http://localhost:3000')
    expect(DEFAULT_API_URL).toBe('http://localhost:3000')
  })
  it('uses the default when empty or whitespace-only', () => {
    expect(normalizeApiUrl('')).toBe(DEFAULT_API_URL)
    expect(normalizeApiUrl('   ')).toBe(DEFAULT_API_URL)
  })
  it('keeps a valid URL unchanged', () => {
    expect(normalizeApiUrl('https://api.example.test')).toBe('https://api.example.test')
  })
  it('trims surrounding whitespace', () => {
    expect(normalizeApiUrl('  http://x.test  ')).toBe('http://x.test')
  })
  it('strips trailing slashes', () => {
    expect(normalizeApiUrl('http://localhost:3000/')).toBe('http://localhost:3000')
    expect(normalizeApiUrl('http://x.test/api///')).toBe('http://x.test/api')
  })
})
```

`src/App.test.tsx` (asserts against the imported `apiUrl`, not a literal, because Vitest also loads a developer's local `.env`):

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { apiUrl } from './config'

describe('App', () => {
  it('shows the app name and the configured API URL', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Landchecker' })).toBeInTheDocument()
    expect(screen.getByText(apiUrl)).toBeInTheDocument()
  })
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    render(<App />)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test`
Expected: FAIL. `config.test.ts` cannot resolve `./config`; `App.test.tsx` cannot find the "Landchecker" heading.

- [ ] **Step 4: Implement `src/config.ts`**

Export `DEFAULT_API_URL`, `normalizeApiUrl(raw: string | undefined): string` (trim; empty result gives the default; strip trailing `/`s) and `apiUrl`. It is the only file that reads `import.meta.env.VITE_API_URL`.

- [ ] **Step 5: Implement the starter page**

`App` renders an `<h1>` "Landchecker" and a paragraph "API:" followed by the URL in its own `<code>` element (so `getByText(apiUrl)` matches it). No state, no effects, no fetch. Delete the template demo files, keep `main.tsx` mounting `App`, and reduce `index.css` to a minimal reset.

- [ ] **Step 6: Run everything**

Run: `npm run test && npm run lint && npm run format:check && npm run build`
Expected: all exit 0; Vitest reports 7 tests passed. If `format:check` fails, run `npm run format` and re-check.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add config module and starter page with Vitest tests"
```

---

### Task 3: Dev container with hot reload

**Files:**
- Create: `Dockerfile` (the `dev` stage only), `docker-compose.yaml`, `.dockerignore`, `.env.example`
- Modify: `vite.config.ts`

**Interfaces:**
- Consumes: npm scripts from Tasks 1-2; `apiUrl` from `src/config.ts`.
- Produces: Dockerfile stage named `dev`; compose service named `web`, published on `5173:5173`, with a named volume `node_modules` mounted at `/app/node_modules`. Task 4 appends stages `build` and `prod` to the same Dockerfile and must leave `dev` first.

- [ ] **Step 1: Write the files**

- `.env.example`: `VITE_API_URL=http://localhost:3000`.
- `.dockerignore`: `node_modules`, `dist`, `coverage`, `.git`, `.env`, `docs`.
- `vite.config.ts`: add `server: { host: '0.0.0.0', port: 5173, strictPort: true, watch: { usePolling: true } }`.
- `Dockerfile`, stage `dev`: `FROM node:24-alpine AS dev`, `WORKDIR /app`, copy `package*.json`, `npm ci`, copy the rest, `EXPOSE 5173`, `CMD ["npm", "run", "dev"]`.
- `docker-compose.yaml`: service `web` with `build: { context: ., target: dev }`, port `5173:5173`, volumes `.:/app` and `node_modules:/app/node_modules`; declare the top-level `node_modules` volume. No `env_file`: Vite reads `.env` from the bind-mounted project root itself.

- [ ] **Step 2: Start from a clean state with no `.env` (fresh-clone case)**

Run: `docker info > /dev/null && rm -f .env && docker compose down -v && docker compose up --build -d`
Run: `timeout 90 bash -c 'until curl -sf http://localhost:5173/ > /dev/null; do sleep 1; done'; echo $?`
Expected: `0`.
Run: `curl -s http://localhost:5173/src/config.ts | grep -c '"VITE_API_URL"'`
Expected: `0` (Vite injected no override, so the default applies).

- [ ] **Step 3: Verify hot reload reaches the container**

Run: `curl -s http://localhost:5173/src/App.tsx | grep -c Landchecker` (puts the module in Vite's cache; expect at least `1`).
Edit `src/App.tsx`: change the heading text to `Landchecker HMR`.
Run: `timeout 30 bash -c 'until curl -s http://localhost:5173/src/App.tsx | grep -q "Landchecker HMR"; do sleep 1; done'; echo $?`
Expected: `0`. A non-zero result means file changes on the host are not reaching Vite (polling not working).
Run: `docker compose logs web | grep "hmr update"`
Expected: a line mentioning `/src/App.tsx`.
Revert the edit: `git checkout -- src/App.tsx`.

- [ ] **Step 4: Verify `.env` is honoured**

Run: `printf 'VITE_API_URL=http://api.example.test:3000\n' > .env && docker compose restart web`, wait for the server as in Step 2, then `curl -s http://localhost:5173/src/config.ts | grep -c "api.example.test"`
Expected: at least `1`. Then `rm .env`.

- [ ] **Step 5: Run lint, format, test and build inside the container**

Run: `docker compose run --rm -T web npm run lint && docker compose run --rm -T web npm run format:check && docker compose run --rm -T web npm run test && docker compose run --rm -T web npm run build`
Expected: all exit 0. If `npm ci` failed during the image build with a missing native module, redo Task 1 Step 5.

- [ ] **Step 6: Stop and commit**

```bash
docker compose down
git add Dockerfile docker-compose.yaml .dockerignore .env.example vite.config.ts
git commit -m "feat: add dev container with hot reload"
```

---

### Task 4: Production image served by nginx

**Files:**
- Create: `nginx.conf`
- Modify: `Dockerfile` (append stages after `dev`)

**Interfaces:**
- Consumes: Dockerfile stage `dev` from Task 3 (leave it first and unchanged).
- Produces: stages `build` and `prod`; build argument `VITE_API_URL` (default `http://localhost:3000`); `prod` listens on port 80. A plain `docker build .` builds `prod` because it is the last stage.

- [ ] **Step 1: Write `nginx.conf` and the new stages**

- `build`: `FROM node:24-alpine AS build`, `ARG VITE_API_URL=http://localhost:3000`, `ENV VITE_API_URL=$VITE_API_URL`, copy `package*.json`, `npm ci`, copy the rest, `npm run build`.
- `prod`: `FROM nginx:alpine AS prod`, copy `nginx.conf` to `/etc/nginx/conf.d/default.conf`, copy `/app/dist` from `build` to `/usr/share/nginx/html`, `EXPOSE 80`.
- `nginx.conf`: serve `/usr/share/nginx/html`; `location /` uses `try_files $uri $uri/ /index.html`; `location /assets/` uses `try_files $uri =404`. Caching headers and gzip are the builder's call (suggested: `index.html` `no-cache`, `/assets/` long-lived immutable).

- [ ] **Step 2: Build and run the image**

Run: `docker build --target prod -t landchecker-web:prod . && docker run -d --rm -p 8080:80 --name landchecker-web-prod landchecker-web:prod`
Expected: build succeeds; container starts.

- [ ] **Step 3: Verify serving and the single-page-app fallback**

Run: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/`
Expected: `200`.
Run: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/watchlist && curl -s http://localhost:8080/watchlist | grep -c 'id="root"'`
Expected: `200`, then at least `1` (a direct load of a non-root path returns the app shell).
Run: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/assets/missing.js`
Expected: `404`.
Run: `curl -s http://localhost:8080/ | grep -o '/assets/[^"]*\.js'` then request that path.
Expected: the asset returns `200` with a JavaScript content type.

- [ ] **Step 4: Verify the build argument**

Run: `docker build --target prod --build-arg VITE_API_URL=http://api.example.test -t landchecker-web:prod-arg .`
Run: `docker run --rm --entrypoint grep landchecker-web:prod-arg -rl api.example.test /usr/share/nginx/html/assets`
Expected: prints a `.js` file path.
Run: `docker run --rm --entrypoint grep landchecker-web:prod -rl "http://localhost:3000" /usr/share/nginx/html/assets`
Expected: prints a `.js` file path (default used when no argument is given).

- [ ] **Step 5: Clean up and commit**

```bash
docker stop landchecker-web-prod
docker rmi landchecker-web:prod-arg
git add Dockerfile nginx.conf
git commit -m "feat: add production image served by nginx"
```

---

### Task 5: README and final verification

**Files:**
- Modify: `README.md` (replace the empty file)

**Interfaces:**
- Consumes: everything above. The README documents only commands that this task verifies.

- [ ] **Step 1: Write the README**

Sections: what this repo is; prerequisites (Docker only); quick start (`docker compose up --build`, optional `cp .env.example .env`, open http://localhost:5173); the `VITE_API_URL` variable and its default; running `lint`, `format`, `test`, `build` with `docker compose run --rm web npm run <script>`; adding a dependency with `docker compose run --rm web npm install <package>`; picking up dependency changes made elsewhere with `docker compose down -v` then `docker compose up --build` (the `node_modules` volume is not refreshed by rebuilds); building the production image (`docker build --target prod --build-arg VITE_API_URL=<url> -t landchecker-web .`, run with `-p 8080:80`); and "Connecting to the API": the API repo must enable CORS by uncommenting `gem "rack-cors"` in its Gemfile and the block in `config/initializers/cors.rb`, with `origins "http://localhost:5173"` for development.

- [ ] **Step 2: Verify the dependency procedure the README describes**

Run: `docker compose up --build -d`, wait for the server, then `docker compose run --rm -T web npm install --no-save is-odd`
Expected: exit 0 (installing into the volume-backed `node_modules` works).
Run: `docker compose down -v && docker compose up --build -d`, wait for the server, then `docker compose run --rm -T web npm ls is-odd`
Expected: reports `(empty)` and exits 1, confirming the documented reset returns to the lockfile's state.

- [ ] **Step 3: Run the spec's "Done means" checks from a clean state**

Run: `docker compose down -v && docker compose up --build -d`, then `curl -s http://localhost:5173/ | grep -c "Landchecker"` (expect at least `1`) and repeat the Task 3 Step 3 hot reload check.
Run: `docker compose run --rm -T web npm run lint && docker compose run --rm -T web npm run test && docker compose run --rm -T web npm run build`
Expected: all exit 0.
Run the Task 4 Steps 2-3 checks against a fresh `docker build --target prod` image.
Expected: same results as before. Then `docker compose down` and `docker stop landchecker-web-prod`.

- [ ] **Step 4: Confirm the tree is clean and commit**

Run: `git status --short`
Expected: only `README.md` modified; no `node_modules/`, `dist/` or `.env`.

```bash
git add README.md
git commit -m "docs: add README with run instructions"
```
