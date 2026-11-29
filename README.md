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

- `src/main.js` — Electron main process: window creation and IPC handlers
- `src/preload.js` — sandboxed bridge exposed to the page as `window.fcraft`
- `src/index.html` / `src/styles.css` / `src/renderer.js` — the UI
