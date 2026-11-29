# FCRAFT

A Custom Minecraft Client With Cloud Sync

## Stack

Electron + React 19 + Vite + Tailwind CSS v4 + Framer Motion.

## Getting started

```powershell
npm install
npm start
```

`npm start` is the only command you need. It boots the Vite dev server, waits
for it, then opens the Electron app with the launcher UI and hot reload — no
build step.

> On Windows PowerShell with script execution disabled, use `npm.cmd start`.

`npm run build` exists only for producing a distributable bundle later; it is
not needed to run the app.

## Layout

- `index.html` — standalone "coming soon" page (not part of the Vite build)
- `public/` — logo and background video, shared by both pages
- `electron/main.js` — main process: window, IPC, `app://` protocol for `dist/`
- `electron/preload.js` — sandboxed bridge exposed as `window.fcraft`
- `src/index.html` — Vite entry
- `src/main.jsx` — React root
- `src/App.jsx` — app shell, background video and routes
- `src/pages/` — `Home`, `Servers`, `Mods`, `Settings`, `About`
- `src/components/` — `Sidebar`, `Titlebar`, `Page`, `Switch`, `Avatar`,
  `Wordmark`, `Icons`
- `src/lib/assets.js` — resolves `public/` assets in dev and production
- `src/index.css` — Tailwind entry, theme tokens, shared background/wordmark CSS
- `scripts/start.js` — the `npm start` entry point (Vite + Electron)
- `vite.config.mjs` — Vite config (`root: src`, Tailwind + React plugins)

Pages are plain React components registered as routes in `src/App.jsx`; adding
one is just a new file in `src/pages/` plus a `<Route>` entry.
