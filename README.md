# Flickr Photo Search

Search and browse public photos from the [Flickr public feed](https://www.flickr.com/services/feeds/docs/photos_public/) (no API key needed).

**Live demo:** <https://anujsaxenadev.github.io/Flickr-Photo-Search/>

![Flickr Photo Search](docs/screenshot.png)

## Architecture

```
Browser
  │
  ▼
API Gateway :4000 ── serves the built frontend, security headers, rate limiting, /api proxy
  ├──► Search Service :4001 ── query validation, LRU cache, Flickr feed provider
  └──► Media Service  :4002 ── host allowlist, size variants, disk image cache
```

Local `npm start` runs this full stack. The GitHub Pages demo runs only the frontend as a static site: it calls the Flickr feed directly with JSONP and loads images from Flickr URLs. Static mode starts with `VITE_STATIC_DEMO=true` (or a production build under a subpath with no `VITE_API_BASE_URL`).

### Layout

```
packages/shared/     Shared types, AppError, logger, env helpers
services/gateway/    Public API gateway and frontend host
services/search/     Search validation, caching, Flickr provider
services/media/      Image proxy, size variants, disk cache
frontend/            React + Vite + TypeScript UI
scripts/start.mjs    Starts all services locally
```

## Tech stack

React 19, Vite 8, TypeScript 6, Express 5, Zod 4, lru-cache 11, Vitest 5, ESLint 10, Node.js >= 22.12.

Services follow SOLID with interfaces (`PhotoProvider`, `PhotoCache`, `MediaStore`) for easy testing. Errors share one JSON shape: `{ "error": { "code", "message", "details"? } }`.

## Run locally

```bash
npm install
cp .env.example .env   # optional
npm run build
npm start              # http://127.0.0.1:4000
```

Dev server with hot reload (keep `npm start` running too):

```bash
npm run dev -w @flickr/frontend   # http://127.0.0.1:5173, proxies /api to :4000
```

| Command | Description |
| --- | --- |
| `npm run build` | Build all workspaces |
| `npm start` | Start search, media, and gateway services |
| `npm test` | Run Vitest tests |
| `npm run lint` | Lint JavaScript and TypeScript |
| `npm run check` | Run lint, tests, and build |

## GitHub Pages

The workflow `.github/workflows/pages.yml` builds `frontend` with `VITE_STATIC_DEMO=true` and `VITE_BASE_PATH=/Flickr-Photo-Search/` on pushes to `main` or `master` (or manual runs). It deploys `frontend/dist` through GitHub Pages Actions and also copies the build (`index.html`, `assets/`, `.nojekyll`) to the repository root, so the default branch-based Pages source serves the app.

```bash
# Build and preview the static demo locally (serves at /Flickr-Photo-Search/)
VITE_STATIC_DEMO=true VITE_BASE_PATH=/Flickr-Photo-Search/ npm run build -w @flickr/frontend
npm exec -w @flickr/frontend -- vite preview --base /Flickr-Photo-Search/ --host 127.0.0.1 --port 4173
```

## Environment variables

Copy `.env.example` to `.env`. Services load the root `.env` when present. Frontend variables are read at build time.

| Variable | Default | Used by |
| --- | --- | --- |
| `GATEWAY_PORT` | `4000` | gateway |
| `SEARCH_PORT` | `4001` | search |
| `MEDIA_PORT` | `4002` | media |
| `SEARCH_SERVICE_URL` | `http://127.0.0.1:4001` | gateway |
| `MEDIA_SERVICE_URL` | `http://127.0.0.1:4002` | gateway |
| `FRONTEND_DIST_DIR` | `frontend/dist` | gateway |
| `FLICKR_FEED_URL` | Flickr public feed | search |
| `UPSTREAM_TIMEOUT_MS` | `10000` | all services |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | `60000` / `120` | gateway |
| `SEARCH_CACHE_TTL_MS` / `SEARCH_CACHE_MAX_ENTRIES` | `300000` / `200` | search |
| `MEDIA_CACHE_DIR` | `.cache/media` | media |
| `MEDIA_CACHE_TTL_MS` / `MEDIA_MAX_BYTES` | `86400000` / `10485760` | media |
| `MEDIA_ALLOWED_HOSTS` | Flickr static hosts | media |
| `LOG_LEVEL` | `info` | all |
| `VITE_API_BASE_URL` | `/api` | frontend |
| `VITE_STATIC_DEMO` | unset | frontend |
| `VITE_BASE_PATH` | `/` | frontend |

## API (gateway :4000)

| Path | Description |
| --- | --- |
| `GET /api/health` | Health check |
| `GET /api/search?q=nature&refresh=0` | Search photos by tag; `refresh=1` skips the cache |
| `GET /api/media/image?url=<flickr-url>&size=z` | Cached image variant; sizes `n`, `m`, `z`, `c`, `b` |

## Features

- Responsive photo grid, skeleton loading, empty and error states, refresh
- Accessible lightbox with keyboard navigation (`Escape`, arrow keys)
- Shareable search URLs (`?q=`)
- Search and image caching, input validation, Flickr host allowlist, rate limiting, security headers
- 48 Vitest tests and ESLint checks
