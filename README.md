# Becoming — 2027 (Installable PWA)

An offline-first, mobile-first Progressive Web App for your daily Universe Signs, Wins, Weekly & Monthly Check-Ins, **Health — Pink Catalog** calendar, and mindful **Money Ledger (₹)**.

## Files
- `index.html` — App shell, PWA/iOS meta tags, and all 5 tabs
- `styles.css` — Mobile-first design system with safe-area inset support
- `app.js` — Offline persistence (`localStorage` + automatic migration from `becoming_2027_v1`), Service Worker lifecycle, install prompt handling, and backup export/import
- `sw.js` — Versioned offline-first Service Worker (`becoming-pwa-v1.0.0`)
- `manifest.webmanifest` — Standalone app manifest with maskable icons and app shortcuts
- `icons/` — Vector favicon (`favicon.svg`), `apple-touch-icon.png` (180×180), `icon-192.png`, `icon-512.png`, and `icon-maskable-512.png`

## Deploying for Mobile Installation
Service workers and home-screen installation require **HTTPS** (or `localhost` for testing). Deploy the contents of this folder to any static HTTPS host:
- **Netlify Drop / Netlify** — Drag and drop the `becoming-pwa` folder
- **Vercel / Cloudflare Pages** — Connect the folder or repo as a static site (no build step needed)
- **GitHub Pages** — Push the folder contents to a repo and enable Pages (all paths are relative, so project subpaths work out of the box)

## Installing on Your Phone
- **Android (Chrome)**: Open the deployed HTTPS URL and tap **Install** in the app banner (or **⋮ → Install app**).
- **iPhone / iPad (Safari)**: Open the deployed HTTPS URL, tap **Share**, then **Add to Home Screen**.
- **Backup & Restore**: Open the gear icon in the top-right corner to export or import all your data as a `.json` file.

## Updating the App
When you edit files and redeploy, bump `CACHE_VERSION` inside `sw.js`. Users will see a subtle toast inviting them to refresh into the new version.
