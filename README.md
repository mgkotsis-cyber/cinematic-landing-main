# Cinematic Landing: Next.js + Cloudflare + Headless WordPress

This project now runs with Next.js for the frontend and a Cloudflare Worker API layer in front of WordPress.

## Stack

- Frontend: Next.js App Router (`app/`) using existing HTML/CSS/JS assets
- API: Cloudflare Worker (`src/worker.js`)
- CMS: Headless WordPress REST API

## 1. Install

```bash
npm install
```

## 2. Run Next.js frontend

Create `.env.local` and set:

- `NEXT_PUBLIC_WORDPRESS_API_URL`: WordPress JSON root (`https://site.com/wp-json`)
- `NEXT_PUBLIC_SITE_URL`: Public site URL (`https://entertainer.gr`)

```bash
npm run dev
```

Default URL:

- `http://localhost:3000/`
- `http://localhost:3000/admin` (redirects to `/admin.html`)

## 3. Configure Worker environment

Copy `.dev.vars.example` to `.dev.vars` and set real values:

- `WP_API_BASE`: WordPress JSON root (`https://site.com/wp-json`)
- `WP_CONTENT_ENDPOINT`: endpoint that returns `{ contentData, popularData }`
- `WP_SAVE_ENDPOINT`: endpoint that accepts POST of the same JSON
- `WP_UPLOAD_ENDPOINT`: usually `.../wp/v2/media`
- `WP_USERNAME` + `WP_APP_PASSWORD`: WordPress Application Password credentials
- `ADMIN_TOKEN`: token required by write endpoints

## 4. Run Worker locally

```bash
npm run dev:worker
```

Default local Worker URL:

- `http://127.0.0.1:8787/api/health`
- `http://127.0.0.1:8787/api/content`

The frontend/admin files auto-use that API base when opened on `localhost`.

## 5. Build + Deploy Worker

```bash
npm run cf:build
npm run cf:deploy
```

## API routes

- `GET /api/health`: health check
- `GET /api/content`: fetch content from WordPress
- `POST /api/content`: save content JSON to WordPress (`X-Admin-Token` required)
- `POST /api/upload`: upload image to WordPress media library (`X-Admin-Token` required)

## Notes for WordPress

- Read mode works either with:
  - custom `WP_CONTENT_ENDPOINT` returning `{ contentData, popularData }`, or
  - fallback to `wp/v2/posts` mapping.
- Save mode requires a custom `WP_SAVE_ENDPOINT` that accepts full JSON and persists it.
- A ready minimal WP plugin is included at `wordpress/entertainer-headless-endpoints.php`.
