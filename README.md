# ReadBible Web App — v0.2.0

The public web app for **Read Bible**, deployed to
**<https://readbible-web.pages.dev>** on Cloudflare Pages.

This is the standalone web front door: the editorial landing page is now the
app's `/`, the dashboard that used to live at `/home` has been retired, and the
landing page is the single source of truth for first impressions.

---

## Reader interactions

- Tap verses to add them to the selection; tap a selected verse again to remove it.
  No selection-mode button is needed. Shift-click and native text selection still select ranges.
- Highlight, bookmark, underline, copy, share, or add a note to the selected verses.
  Passage notes are added to each verse without overwriting existing notes.
- Verse spacing is tighter. On phones, chapter-end scrolling no longer toggles
  the navigation back and forth, and the lock control fades while the last verse is visible.
- The action pill keeps its original design, now aligned to the right with no visible scroll bar.
- Supported browsers provide brief native vibration feedback for buttons, verse taps and chapter
  gestures. Unsupported browsers (including iPhone Safari) continue without vibration; reduced
  motion disables it.

## What changed in 0.2.0

### The landing page is the front door
- `/` and `/home` both serve the landing page. `/home` is kept only as a legacy
  alias so older bookmarks still resolve correctly.
- The old dashboard (`HomePage`) was removed entirely, along with its styles.
- A visitor with a stale `activePage: 'home'` in `localStorage` is migrated to
  `'landing'` on load, so nobody lands on a dead page.

### The landing page no longer disappears on launch
The cloud-progress restore used to call `openReaderAt()` on mount for signed-in
users on a fresh device, which navigated away from the landing page into the
reader seconds after it appeared. The restore is now guarded by
`activePageRef.current !== 'landing'`, so the public landing page is never
hijacked. Readers still start from the current location via the hero CTA.

### Hero
- "Explore" was replaced with a **Download the app** group (Windows / Mac)
  directly beneath **Start Reading**.
- Each platform button disables itself when no download URL is configured, and
  the handler no longer silently falls back to the other platform's installer
  (a Mac visitor was being handed a Windows `.exe`).

### Daily verse is the hero's focal point
- The static Psalm 119:105 plate became the **actual daily verse**, given a
  filled background (`--lg-plate`) and a "Verse of the day" eyebrow so the whole
  box reads as the focus of the hero.
- The duplicate "Verse of the day" section further down the page is removed,
  along with its component and CSS.

### Closing call to action
- The final section's primary button is now **Start Now** and opens the
  **Prayer List** page.

### Reading Plans page rebuilt
The plan cards had accumulated roughly seventy competing CSS rules across
`app.css` and `home.css` — five generations of `home-plan-card` /
`home-plan-book` / `home-plan-row` definitions, many with `!important`. The
symptom was cards whose book tab was forced to `width: 100%` +
`align-self: stretch` inside an `align-items: center !important` flex column, so
the layout fought itself and the boxes rendered broken.

Rather than keep patching individual rules, the whole plans layout is now
re-declared once in `src/styles/plans.css`, which is imported **last** so it
wins. The `!important` flags in that file are load-bearing: they out-rank the
legacy rules it replaces.

### Sidebar rebuilt
`src/styles/sidebar.css` is the single source of truth for every rail colour.
Five generations of contradictory overrides were removed from `app.css` — the
worst of which set light-mode text to cream on a light rail, making the nav
labels invisible. **Light mode is now one flat parchment colour with no
gradient**; the gradient is retained only under `.theme-dark`.

---

## Tech stack

Vite 5 · React 18 · React Router 7 · Zustand 5 · TanStack Query 5 · Supabase
Auth (email + passkeys) · Tailwind 3 · Cloudflare Pages (+ Pages Functions)

## Getting started

```bash
npm install
npm run dev        # local dev server
npm run build      # tsc --noEmit && vite build
npm run preview    # serve the production build
npm test           # node:test unit tests
```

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

## Deploying

The project is a **Direct Upload** Cloudflare Pages project, so deployments are
push-based from your machine rather than automatic from git. There is no Git
provider attached.

```bash
npm run build
npx wrangler pages deploy dist --project-name readbible-web --branch main
```

> **Important:** run the deploy with `CI=true` set. Without it, wrangler blocks
> on an interactive prompt and the command hangs indefinitely with no output.

```powershell
$env:CI = 'true'
npx wrangler pages deploy dist --project-name readbible-web --branch main
```

`wrangler.jsonc` points `pages_build_output_dir` at `./dist`. The `functions/`
directory is uploaded automatically as a Pages Function; it proxies `/api/*` to
the Worker API.

## Environment

Copy `.env.example` to `.env` and fill in the values. The Supabase URL and anon
key are public client values and are safe in the browser. Never commit `.env`.

| Variable | Purpose |
| --- | --- |
| `VITE_BIBLE_DATA_MODE` | `local` (static JSON) or `api` (via the Pages Function) |
| `VITE_BIBLE_API_BASE_URL` | Base path for the API proxy when in `api` mode |
| `VITE_DESKTOP_DOWNLOAD_WINDOWS_URL` | Enables the Windows download button |
| `VITE_DESKTOP_DOWNLOAD_MAC_URL` | Enables the Mac download button |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Supabase auth |
| `VITE_SUPABASE_GOOGLE_ENABLED` | Set `true` once the Google provider is enabled |

## Project layout

```
src/
  App.jsx                 # routing, app state, landing-page surface
  main.tsx                # entry; CSS import order matters (see below)
  components/
    LandingPage.jsx       # public landing page
    Sidebar.jsx           # app rail
    PlansPage.jsx         # reading plans (uses home-plan-* class names)
  styles/
    app.css               # legacy catch-all; still has many competing rules
    home.css              # plan detail panel + profile menu
    landing.css           # landing page
    sidebar.css           # SIDEBAR COLOUR SOURCE OF TRUTH
    plans.css             # PLANS LAYOUT SOURCE OF TRUTH (imported last)
```

### CSS import order matters

`plans.css` and `sidebar.css` are imported last **on purpose**. Both re-declare
rules that still exist, in weaker form, earlier in `app.css`. They rely on
source order plus `!important` to win. Moving either import earlier will
silently reintroduce the broken plan cards and the invisible sidebar labels.

## Known issues / future work

- `app.css` still contains many superseded rules for components outside the
  sidebar and plans page. It is a legacy catch-all and a good candidate for
  the same treatment the sidebar and plans page received.
- The bundle exceeds Vite's 500 kB warning threshold; code-splitting the Bible
  data would address it.
