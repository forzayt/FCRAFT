# FCRAFT

A Custom Minecraft Client With Cloud Sync

## Stack

Electron with a plain HTML/CSS/JS renderer — no React, no bundler, no build step.

## Run

```powershell
npm install
npm start
```

`npm start` launches Electron directly. The renderer is served through a
privileged `app://` scheme (restricted to `src/` and `resources/`), so relative
paths, media streaming and the preload bridge behave like a normal origin.

> On Windows PowerShell with script execution disabled, use `npm.cmd start`.

## Layout

- `index.html` — standalone "coming soon" page (not part of the app)
- `resources/` — `logo.png`, `bg_video.mp4`, `bgm.mp3`
- `electron/main.js` — window, `app://` protocol, IPC
- `electron/preload.js` — sandboxed bridge exposed as `window.fcraft`
- `src/index.html` — app shell (sidebar, titlebar, background video, background
  music, page outlet)
- `src/main.js` — bootstrap: renders sidebar + titlebar, starts the router
- `src/core.js` — the `FCRAFT` namespace shared by all renderer scripts
- `src/router.js` — hash router (`#/home`, `#/servers`, `#/mods`, …)
- `src/components/` — `icons`, `avatar`, `wordmark`, `switch`, `page`,
  `sidebar`, `titlebar`, `audio`
- `src/pages/` — `home`, `servers`, `mods`, `settings`, `about`
- `src/styles/` — `base`, `layout`, `sidebar`, `titlebar`, `home`, `pages`

## Adding a page

1. Create `src/pages/<name>.js` and register `FCRAFT.pages.<name>` with `id`,
   `label`, `icon`, `render()` and an optional `mount(root)`.
2. Add the `<script>` tag to `src/index.html`, before `router.js`.

The sidebar, route and active indicator pick it up automatically.
