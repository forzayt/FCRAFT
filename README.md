# FCRAFT

A Custom Minecraft Client With Cloud Sync

## Getting started

```powershell
npm install
npm start
```

> On Windows PowerShell with script execution disabled, use `npm.cmd start`
> (or `npx.cmd electron .`) instead of `npm start`.

## Layout

- `index.html` — standalone "coming soon" page (served from the repo root)
- `public/` — logo and background video assets
- `src/main.js` — Electron main process: window creation, IPC handlers
- `src/preload.js` — sandboxed bridge exposed to the page as `window.fcraft`
- `src/index.html` — app shell (sidebar, titlebar, page outlet, background)
- `src/core.js` — shared `FCRAFT` namespace for the renderer scripts
- `src/router.js` — hash-based router (`#/home`, `#/servers`, …)
- `src/renderer.js` — bootstraps the sidebar, titlebar and router
- `src/components/` — `icons.js`, `sidebar.js`, `titlebar.js`
- `src/pages/` — one module per page: `home.js`, `servers.js`, `mods.js`,
  `settings.js`, `about.js`
- `src/styles/` — split stylesheets: `base`, `layout`, `sidebar`, `titlebar`,
  `home`, `pages`

Each page module registers itself on `FCRAFT.pages` and exposes `render()`
(plus an optional `mount(root)` for post-render wiring), so adding a page means
dropping a file into `src/pages/` and adding its `<script>` tag to
`src/index.html`.
