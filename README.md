# Web App

This is the responsive web version of the Bible app. It preserves the existing UI and navigation while adapting to mobile/tablet/desktop breakpoints.

## Scripts
- `npm run dev`
- `npm run build`
- `npm run preview`

## Deployment
- Build from this folder with `npm run build`.
- Deploy the generated `dist/` folder to a static host such as Cloudflare Pages.
- Cloudflare Pages build command for local static Bible data: `npm run build`
- Cloudflare Pages build command for Worker-backed Bible data: `npm run build:api`
- Cloudflare Pages output directory: `dist`
- `_redirects` keeps React Router deep links such as `/bible/Joh/3` working after deployment.
- `_headers` adds basic static asset caching and browser safety headers.
- Full Cloudflare setup checklist: `../docs/cloudflare-deployment.md`.

## Bible Data Mode
- Default mode is local static JSON, so the reader works without a backend.
- Set `VITE_BIBLE_DATA_MODE=api` to read Bible chapters/search from the Worker API instead of bundling local Bible JSON.
- Set `VITE_BIBLE_API_BASE_URL` to the Worker API base path. Use `/api` when the Worker is routed under the same domain.
- Set `VITE_BIBLE_DATA_MODE=auto` to try the API first and fall back to local static JSON.
- The recommended deployment path is the app's own Cloudflare Worker API, not a third-party Bible API, so scripture reading does not depend on external rate limits or licensing surprises.
- In API mode, Bible JSON files live in `public/bibles/` as cacheable static assets. The Worker fetches them through `BIBLE_ASSET_BASE_URL`, keeping D1 and the Worker bundle small.

## Notes
Offline functionality is intentionally removed. Data should be fetched via API and cached by the web layer as needed.
