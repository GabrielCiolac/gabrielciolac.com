# gabrielciolac.com

Static site served from a home TrueNAS box.

**Pipeline:** merge to `main` → GitHub Actions builds an nginx image →
`ghcr.io/gabrielciolac/gabrielciolac.com:latest` → a cron job on the NAS
(`/root/bin/site-autodeploy`) pulls it and redeploys the
`gabrielciolac-site` TrueNAS app (host port 30080) → nginx-proxy-manager
terminates TLS for `gabrielciolac.com` / `www`.

The homepage is a point-and-click room built with Astro: `src/pages/index.astro` (document head, room markup and overlays), `src/styles/room.css` (all styles), and `src/scripts/room.js` (hotspots, puppet animation, overlays) with its pure helpers in `src/scripts/{logic,win98,album,sound}.js`. The painted layers live in `public/room/` and are copied to `dist/room/` unchanged. Art sources and the generation scripts live outside the repo in `~/co/gabrielciolac-art/`.

**Time and weather:** the room swaps between four paintings (`room/room-{dawn,day,dusk,night}.webp`) using Toronto's sunrise and sunset, and the window shows live weather and temperature. A NAS cron job (`/root/bin/fetch-weather`, hourly at :03, source in `ops/fetch-weather.py`) writes Open-Meteo data to `/mnt/.ix-apps/app_mounts/gabrielciolac-site/data/weather.json`, which is bind-mounted read-only and served as `/data/weather.json`, so visitors never contact Open-Meteo themselves (the page only falls back to it if the file is missing). Add `#preview` to the URL to flip through every time of day, weather and temperature. The logic lives in `src/scripts/logic.js`.

**The computer:** clicking the desk computer opens a Windows 98-style desktop — teal background, taskbar, Start menu, a pixel Desk Wizard, and working Minesweeper and Solitaire. Game rules live in `src/scripts/win98.js` (imported by the page's room script and by the tests). Deep links for testing: `#desk`, `#desk-mines`, `#desk-sol`, `#desk-about`, `#desk-wizard`.

**The photo book:** the album on the desk and the framed prints on the wall open a painted photo album: a closed plum cover, then an open spread with prints mounted on the pages. Prints live in a PocketBase `photos` collection (filled in from the dashboard, like the blog): each record has an image, an optional title, place, date, and a short `note` that appears when you flip the print over. Page turns use the page textures; on a phone the two pages stack and scroll. Ordering is `order` ascending (1, 2, 3&hellip;), then `taken_at` newest first. The page only asks for PocketBase's resized thumbnails, and nginx returns 404 for a photo file without `?thumb=`, so the camera's original &mdash; EXIF and GPS included &mdash; never leaves the NAS. Deep link: `#album`. The painted assets are `public/room/book-cover.webp`, `public/room/book-open.webp` and `public/room/book-page-{l,r}.webp`; the page rectangles are measured in `src/pages/index.astro`. Art sources and prompts live in `~/co/gabrielciolac-art/`.

**Tests:** `npm test` (or `node --test test/*.test.js`; room logic, game rules, page script, assets, no internal IPs) and `python3 -m unittest discover -s test -p 'test_*.py'` (deploy hook). CI runs both before building an image.

The NAS-side scripts are versioned in `ops/` (`deploy-hook.py`, `deploy-hook-run`, `site-autodeploy`, `fetch-weather.py`, `site-stage`, `stage-router-run`); copy them to `/root/bin/` on the NAS after changing them.

**PR staging:** same-repo PRs deploy to `https://<branch-slug>.gabrielciolac.com` through a Caddy router on the NAS, with cleanup on close. Setup and architecture: [`ops/staging.md`](ops/staging.md).

To make the mail table open an email, set `MAIL_TO` near the top of the script in `src/scripts/room.js`.

Edit `src/` (page, styles, scripts) or `public/room/` (painted assets) to change the site. Preview locally:

```sh
npm install
npm run dev     # dev server
npm run build   # static site in dist/
npm run preview # serve dist/
docker build -t site . && docker run --rm -p 8080:80 --add-host deploy-hook:127.0.0.1 site
```

**Instant redeploys:** after pushing the image, CI sends an HMAC-signed `POST /__deploy`
(secret `DEPLOY_HOOK_SECRET`). nginx forwards it to `deploy-hook:30089`, a listener on the
NAS host that only accepts requests from the app's own Docker network and runs
`site-autodeploy`. An hourly cron is the fallback.
