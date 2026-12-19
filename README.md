# Flickr Photo Search

A modern web app to search and browse public photos from the [Flickr public feed](https://www.flickr.com/services/feeds/docs/photos_public/). The project is organized as a small microservices-oriented monorepo with an API gateway, a search service, a media caching layer, and a React frontend.

**Live demo (GitHub Pages):** <https://anujsaxenadev.github.io/Flickr-Photo-Search/>

![Flickr Photo Search](docs/screenshot.png)

## Architecture

```
Browser
  │
  ▼
┌──────────────────────────────────────────────┐
│ API Gateway (Express)         :4000          │
│ • Serves the built frontend                  │
│ • Security headers and rate limiting         │
│ • Proxies /api/search and /api/media/image   │
└───────────────┬───────────────┬──────────────┘
                │               │
                ▼               ▼
┌───────────────────────┐  ┌───────────────────────────┐
│ Search Service :4001  │  │ Media Service :4002       │
│ • Query validation    │  │ • URL + host allowlist    │
│ • LRU cache with TTL  │  │ • Flickr size variants    │
│ • Flickr feed adapter │  │ • Disk cache with TTL     │
└───────────┬───────────┘  └─────────────┬─────────────┘
            ▼                            ▼
     Flickr Public Feed           live.staticflickr.com
```

### Workspace layout

```
.
├── packages/
│   └── shared/              # Shared types, AppError, env helpers, logger
├── services/
│   ├── gateway/             # Public API gateway and static frontend host
│   ├── search/              # Search service: validation, caching, Flickr provider
│   └── media/               # Media service: image proxy, size variants, disk cache
├── frontend/                # React + Vite + TypeScript user interface
├── scripts/
│   └── start.mjs            # Starts all services locally
├── docs/
│   └── screenshot.png       # App screenshot
├── .env.example             # Environment variable template
└── vitest.config.ts         # Test configuration
```

### Design principles

- **Single responsibility**: each service owns one concern. The gateway handles public entry, search handles photo metadata, media handles image delivery and caching.
- **Dependency inversion**: the search service depends on a `PhotoProvider` interface and a `PhotoCache` interface. The media service depends on a `MediaStore` interface. Tests replace these with fakes.
- **Error handling**: all services share `AppError` and return a consistent JSON error shape `{ "error": { "code", "message", "details"? } }`.
- **Input validation**: search queries and media URLs are validated with Zod. The media service only fetches from allowlisted Flickr hosts, blocks oversized responses, and accepts only image content types.
- **Configuration**: all ports, URLs, cache settings and limits come from environment variables (see `.env.example`).

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8 |
| Backend services | Node.js (>= 22.12), Express 5, TypeScript 6 |
| Validation | Zod 4 |
| Caching | lru-cache 11 (search), disk-backed JSON cache (media) |
| Testing | Vitest 5 |
| Linting | ESLint 10 with TypeScript ESLint |

All dependencies are on their latest stable versions. `package-lock.json` pins the exact resolved versions.

## Getting started

### Prerequisites

- Node.js 22.12 or newer (tested on Node 26)
- npm 11 or newer

### Install and run

```bash
npm install
cp .env.example .env   # optional; sensible defaults are built in
npm run build          # builds shared package, services, and frontend
npm start              # starts search, media, and gateway services
```

Open <http://127.0.0.1:4000> in your browser.

### Development

Run the Vite dev server with hot reload (the gateway and services must also be running):

```bash
npm start                                   # terminal 1: all backend services
npm run dev -w @flickr/frontend             # terminal 2: Vite on :5173
```

Vite proxies `/api` requests to the gateway at `http://127.0.0.1:4000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run build` | Build all workspaces in dependency order |
| `npm start` | Start search, media, and gateway services together |
| `npm test` | Run all Vitest unit and integration tests |
| `npm run lint` | Lint all JavaScript and TypeScript files |
| `npm run check` | Run lint, tests, and build in sequence |

### Tests

There are 42 automated tests covering query validation, Flickr feed parsing, search caching, media URL allowlisting, size variants, image caching, error handling, gateway proxying, and frontend helpers.

```bash
npm test
```

## Environment variables

Copy `.env.example` to `.env` and change values as needed. Services load the root `.env` automatically when it exists.

| Variable | Default | Used by | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | `development` | all | Runtime environment name |
| `LOG_LEVEL` | `info` | all | Logger level: `debug`, `info`, `warn`, `error`, `silent` |
| `GATEWAY_PORT` | `4000` | gateway | Public port for the API gateway and frontend |
| `SEARCH_SERVICE_URL` | `http://127.0.0.1:4001` | gateway | Internal URL of the search service |
| `MEDIA_SERVICE_URL` | `http://127.0.0.1:4002` | gateway | Internal URL of the media service |
| `FRONTEND_DIST_DIR` | `frontend/dist` | gateway | Built frontend directory to serve |
| `UPSTREAM_TIMEOUT_MS` | `10000` | gateway, search, media | Timeout for upstream HTTP calls |
| `RATE_LIMIT_WINDOW_MS` | `60000` | gateway | Rate limit window in milliseconds |
| `RATE_LIMIT_MAX` | `120` | gateway | Maximum `/api` requests per IP per window |
| `SEARCH_PORT` | `4001` | search | Search service port |
| `FLICKR_FEED_URL` | `https://www.flickr.com/services/feeds/photos_public.gne` | search | Flickr public feed endpoint |
| `SEARCH_CACHE_TTL_MS` | `300000` | search | Search result cache lifetime |
| `SEARCH_CACHE_MAX_ENTRIES` | `200` | search | Maximum cached search queries |
| `MEDIA_PORT` | `4002` | media | Media service port |
| `MEDIA_CACHE_DIR` | `.cache/media` | media | Disk cache directory for images |
| `MEDIA_CACHE_TTL_MS` | `86400000` | media | Image cache lifetime |
| `MEDIA_MAX_BYTES` | `10485760` | media | Maximum image size in bytes |
| `MEDIA_ALLOWED_HOSTS` | Flickr static hosts | media | Comma-separated allowed image hostnames |
| `VITE_API_BASE_URL` | `/api` | frontend | Base path for frontend API requests |
| `VITE_STATIC_DEMO` | unset | frontend | Set to `true` to query the Flickr public feed directly with JSONP |
| `VITE_BASE_PATH` | `/` | frontend | Asset base path for the build (for example `/Flickr-Photo-Search/`) |

## GitHub Pages (static demo)

The default local mode uses the gateway and microservices. For GitHub Pages, the frontend can run as a static site that calls the Flickr public feed directly with JSONP. This mode needs no backend.

Live site: <https://anujsaxenadev.github.io/Flickr-Photo-Search/>

- Static mode turns on when `VITE_STATIC_DEMO=true`, or when a production build is deployed under a subpath (such as `/Flickr-Photo-Search/`) without `VITE_API_BASE_URL`.
- In static mode, searches call the Flickr public feed directly, and images load from Flickr image URLs instead of the media proxy.
- `VITE_BASE_PATH` sets the asset base path. The workflow uses `/Flickr-Photo-Search/`.
- `.github/workflows/pages.yml` builds `frontend` with `VITE_STATIC_DEMO=true` and `VITE_BASE_PATH=/Flickr-Photo-Search/`, then deploys `frontend/dist` to GitHub Pages on each push to `main` (or by manual run).

To build the static demo locally:

```bash
VITE_STATIC_DEMO=true VITE_BASE_PATH=/Flickr-Photo-Search/ npm run build -w @flickr/frontend
npm exec -w @flickr/frontend -- vite preview --base /Flickr-Photo-Search/ --host 127.0.0.1 --port 4173
```

To try it locally at the root path:

```bash
VITE_STATIC_DEMO=true npm run build -w @flickr/frontend
npm run preview -w @flickr/frontend
```

In the repository settings, set **Pages > Build and deployment > Source** to **GitHub Actions**. The local `npm start` flow on `http://127.0.0.1:4000` stays the default and does not use static mode.

## API

All public endpoints are exposed by the gateway on port `4000`.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Gateway health check |
| `GET` | `/api/search?q=nature&refresh=0` | Search public Flickr photos by tag. `refresh=1` bypasses the cache |
| `GET` | `/api/media/image?url=<flickr-url>&size=z` | Fetch a cached image variant. Sizes: `n`, `m`, `z`, `c`, `b` |

Example response from `/api/search`:

```json
{
  "query": "nature",
  "count": 20,
  "cached": false,
  "fetchedAt": "2026-12-19T05:16:46.000Z",
  "photos": [
    {
      "id": "55715791277_aa7cf435bd",
      "title": "Hawaiian beet webworm moth",
      "author": "Scientific Photography",
      "link": "https://www.flickr.com/photos/13070711@N03/55715791277/",
      "imageUrl": "https://live.staticflickr.com/65535/55715791277_aa7cf435bd_m.jpg",
      "publishedAt": "2026-12-19T04:48:05Z",
      "takenAt": "2026-12-17T11:36:53-08:00",
      "tags": ["moth", "nature"]
    }
  ]
}
```

## Features

- Tag search against the public Flickr feed (no API key required)
- Responsive masonry photo grid with hover details and image fallbacks
- Skeleton loading states, empty state, error state with retry, and refresh action
- Accessible lightbox viewer with keyboard navigation (`Escape`, arrow keys) and focus handling
- Shareable search URLs using the `?q=` query parameter
- In-memory search cache and persistent disk media cache
- Input validation, SSRF protection through a host allowlist, rate limiting, and security headers

Photos are provided by the Flickr community. Each photo links back to its owner on Flickr.
