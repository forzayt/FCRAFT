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
- `resources/` — `logo.png`, `bgm.mp3`
- `walls.json` — array of wallpaper video URLs; the first is the default
- `electron/main.js` — window, `app://` protocol, IPC
- `electron/preload.js` — sandboxed bridge exposed as `window.fcraft`
- `src/index.html` — app shell (sidebar, titlebar, background video, background
  music, page outlet, login view)
- `src/main.js` — bootstrap: restores the saved user or shows login, then starts
  the launcher + router
- `src/core.js` — the `FCRAFT` namespace shared by all renderer scripts
- `src/router.js` — hash router (`#/home`, `#/worlds`, `#/settings`, …)
- `src/components/` — `icons`, `avatar`, `wordmark`, `switch`, `page`,
  `sidebar`, `titlebar`, `audio`, `background`
- `src/pages/` — `home`, `worlds`, `settings`, `about`
- `src/pages/login/` — `login.js` + `login.css` (username-only entry screen)
- `src/styles/` — `base`, `layout`, `sidebar`, `titlebar`, `home`, `pages`

Worlds are local folders under `worlds/` at the project root (gitignored). The
Worlds page lists them and **Add world** prompts for a name and creates the
folder there. Each row has a delete button with confirmation. Errors such as
duplicate names appear as an in-app toast.

## Login

On first launch the app shows a two-pane login screen: the looping background
video fills the left half, the right half holds a username-only form. The name
is written to `<userData>/users/user.json` through IPC, so subsequent launches
skip the login screen and the name appears in the profile chip on Home.

Settings has **Background music** mute toggle, **Background transparency**
slider, a **Wallpaper** picker, and a **Java runtime** row. The music, dimming
and wallpaper choices persist in `localStorage` and are restored on launch.

Wallpapers are MP4 URLs listed in `walls.json`. The **Change** button opens a
modal that lazy-loads previews; each visible video is downloaded into
`<userData>/wallpapers` (with progress shown on its card) and played back from
that local cache through the `wallpaper://` scheme. Selecting one saves the
preference and applies it immediately. Uncached videos show a circular download
progress ring, and downloads run one at a time. The **Wallpaper cache** row at
the bottom of Settings shows the cache size, updates live as downloads finish,
and can delete the cache after confirmation.

If Java is missing, **Install Java** downloads and unpacks a Temurin 25 JRE
inside `<userData>/java` entirely from the launcher (with a live progress bar);
no browser is opened. The installed runtime is recorded in
`<userData>/java/installed.json` and reused on later launches. **Uninstall**
removes that launcher-managed copy after confirmation; system Java is never
touched.

The **Minecraft** row works the same way: it detects an installed client
(launcher-managed or an existing `%APPDATA%/.minecraft` version), or downloads
the latest official release client JAR from Mojang inside the launcher with a
live progress bar into `<userData>/minecraft`. **Uninstall** is available for
any detected install: it removes the launcher-managed copy and, for a system
install, only that version's folder under `%APPDATA%/.minecraft/versions`
(saves, mods and other versions are untouched). Both removals show the same
live progress bar as installation.

Each world row has a play button. On first launch the launcher prepares the
version's libraries, natives and asset index in `<userData>/minecraft`, then
starts the game with the saved username. A junction links
`worlds/<name>` to the game's `saves` folder, so edits stay in the project
folder. Versions that support quick play open the world directly; the progress
strip above the list shows download and startup stages. If the folder has no
`level.dat`, Minecraft opens to the main menu so a new world can be created
there. Java is upgraded automatically when a version needs a newer major.

Clicking the profile chip on Home opens a dropdown with **Log out**. It asks for
confirmation, deletes the JSON file and reloads into the login screen.

The bridge is `window.fcraft.user.get()` / `.save(username)` / `.clear()`;
profile data never goes through the `app://` file handler.

## Adding a page

1. Create `src/pages/<name>.js` and register `FCRAFT.pages.<name>` with `id`,
   `label`, `icon`, `render()` and an optional `mount(root)`.
2. Add the `<script>` tag to `src/index.html`, before `router.js`.

The sidebar, route and active indicator pick it up automatically.
