# FCRAFT

<p align="center">
  <img src="resources/demo.png" alt="FCRAFT launcher demo" width="100%" />
</p>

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

## Releases

`.github/workflows/release.yml` builds the Windows NSIS installer on every push
to `main` and on manual **Run workflow**. The package version in `package.json`
drives both the release tag (`v<version>`) and the installer name
(`FCRAFT-Setup-<version>-win-x64.exe`). Electron Builder publishing is disabled;
the workflow's release action handles the GitHub Release.

The workflow only builds and publishes when `config/release.json` contains
`"release": "true"` (boolean `true` also works). With `"release": "false"` the
build and release steps are skipped entirely — no installer, no artifact, and
no GitHub Release.

```powershell
npm run build:win
```

## Layout

- `index.html` — standalone "coming soon" page (not part of the app)
- `resources/` — `logo.png`, `demo.png`, `bgm.mp3`
- `walls.json` — array of wallpaper video URLs; the first is the default
- `electron/main.js` — window, `app://` protocol, IPC
- `electron/screenshot-manager.js` — GitHub screenshot sync for the signed-in user
- `electron/world-manager.js` — one private GitHub repo per Minecraft world
- `electron/preload.js` — sandboxed bridge exposed as `window.fcraft`
- `src/index.html` — app shell (sidebar, titlebar, background video, background
  music, page outlet, login view)
- `src/main.js` — bootstrap: restores the saved GitHub session or shows login,
  then starts the launcher + router
- `src/core.js` — the `FCRAFT` namespace shared by all renderer scripts
- `src/router.js` — hash router (`#/home`, `#/worlds`, `#/settings`, …)
- `src/components/` — `icons`, `avatar`, `wordmark`, `switch`, `page`,
  `sidebar`, `titlebar`, `audio`, `background`
- `src/pages/` — `home`, `worlds`, `screenshots`, `settings`, `patchnotes`, `about`
- `src/pages/login/` — `login.js` + `login.css` (GitHub token entry screen)
- `src/styles/` — `base`, `layout`, `sidebar`, `titlebar`, `home`, `pages`

The Worlds page lists real Minecraft saves from
`<userData>/minecraft/game/saves` (`C:\Users\Forza\AppData\Roaming\fcraft\`
on this machine). Only folders containing `level.dat` are shown. There is no
play button on that page; use **Play Now** on Home to start the game. The
list refreshes automatically when that folder changes. The delete button
removes a save after confirmation and deletes its cloud repo.

While signed in, `electron/world-manager.js` gives every save folder its own
private repo named `fcraft_world_<worldname>` under the authenticated GitHub
account. Names that cannot be used directly in a repo name are slugified and
get a short hash suffix; a hidden `.fcraft-world.json` file in each repo stores
the original folder name for pulling. Local world files are compared with the
remote tree by Git blob SHA and changed files are pushed automatically through
a debounced watcher (plus a 60-second safety poll). Deleting a world locally
deletes its repo.

As with screenshots, **pulling never happens on its own**. The **Sync** button
at the top of the Worlds page starts a pull, and it only works when the saves
folder is completely empty. If local worlds are still present they are pushed,
and the status pill explains that pull was skipped. The pill shows
`Sync off`, `Connecting…`, `Syncing…`, `Pushing <world> (N files)…`,
`Pulling <world> (N files)…`, the last `Synced HH:MM` time, or an error state.

The **Screenshots** page below Worlds shows PNG/JPG/WebP images from
`<userData>/minecraft/game/screenshots`, newest first. It refreshes
automatically as Minecraft saves new screenshots, and clicking a thumbnail
opens a full-size preview. Each card has a download button that saves the
original file through a save dialog, plus a delete button with confirmation.
A hint on the page reminds you to press **F2** in game to capture one.

While signed in, `electron/screenshot-manager.js` syncs that folder with a
private GitHub repository named `fcraft_screenshots` owned by the authenticated
GitHub user (the repo is created if it does not exist). New or changed local
images upload automatically through a debounced file watcher. A newly created
empty repo is handled correctly and immediately receives the local screenshots.
Deleting a screenshot locally also removes its GitHub copy.

Pushing is automatic; **pulling never happens on its own**. A **Sync** button at
the top of the page triggers a pull, and it only works when the local screenshots
folder is empty — that avoids re-downloading something you just deleted locally.
If the folder is not empty, local files are still pushed and the status explains
that pull was skipped.

Everything uses the GitHub REST API with the login token — no git installation
is required.

A small live status pill sits next to the **Sync** button. It shows
`Sync off`, `Connecting…`, `Syncing…`, `Pushing N files…`, `Pulling N files…`,
the last `Synced HH:MM` time, or an error state. The indicator spins while work
is in progress and turns green after a successful sync.

The **Patch notes** page is temporarily disabled (its script tag is commented
out in `src/index.html`) because the public GitHub API was hitting 403 rate
limits. When enabled, it shows the latest commits from
`https://github.com/forzayt/FCRAFT/commits/main/` live. Each entry includes the
contributor's avatar and profile link, commit time, title and body, commit SHA
link, verification badge and line/file stats. Data is fetched in the main
process through the GitHub API, cached for 15 minutes, and can be refreshed
manually with the **Refresh** button. The list is paginated five commits per
page with animated page transitions and staggered card entrances.

## Login

On first launch the app shows a two-pane login screen: the looping background
video fills the left half, the right half holds a GitHub access token form with
the prompt “Enter a GitHub access token to continue and sync your worlds to the
cloud”. The token is validated for real against `GET https://api.github.com/user` in the
main process; only a successful response opens the dashboard. Invalid, blocked
or rate-limited tokens show both an error toast and an inline message. A **How to get access
token ? Watch** link below the button opens a YouTube guide in the default
browser.

The validated GitHub profile (`login`, `name`, avatar) becomes the launcher
identity: the Home profile chip shows the real GitHub username and avatar image,
falling back to the pixel avatar if no GitHub image is available. The token is encrypted with
Electron `safeStorage` at `<userData>/auth/github.token`, so later launches
skip the login screen. The old `<userData>/users/user.json` is deleted on
startup and is no longer read or written. Logging out clears the in-memory
session and removes the encrypted token file.

Because GitHub logins can contain characters Minecraft rejects, the offline
player name used for launching is a sanitized version of the GitHub login while
the UI shows the real GitHub username.

Settings starts with a **Cloud sync** row. While a validated GitHub token is
active it shows a green **Cloud sync enabled** label instead of a button; with
no active token it shows a **Sync** button that opens a small UI-only modal. The
token is entered only on the login screen. The rest of Settings has the **Background music** mute toggle,
**Background transparency** slider, a **Wallpaper** picker, **Java** and
**Minecraft** runtime rows, and a **Wallpaper cache** row. Background music starts muted by default; the music,
dimming and wallpaper choices persist in `localStorage` and are restored on
launch.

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

**Play Now** on Home launches Minecraft directly with the saved username; it
does not navigate to the Worlds page. On first launch the launcher prepares the
version's libraries, natives and assets in `<userData>/minecraft`, upgrading
Java automatically when the version needs a newer major. The progress strip
below the button shows download and startup stages. The launcher minimizes
itself as soon as the game process starts. The game uses
`<userData>/minecraft/game` as its game directory, so any worlds created in
gameplay appear on the Worlds page. After clicking **Play Now**, the button
shows a 2-minute cooldown countdown before it can be used again.

Clicking the profile chip on Home opens a dropdown with **Log out**. It asks for
confirmation, clears the encrypted token and reloads into the login screen.

The bridge is `window.fcraft.auth.session()` / `.login(token)` / `.token()` /
`.logout()`; token data never goes through the `app://` file handler.

## Adding a page

1. Create `src/pages/<name>.js` and register `FCRAFT.pages.<name>` with `id`,
   `label`, `icon`, `render()` and an optional `mount(root)`.
2. Add the `<script>` tag to `src/index.html`, before `router.js`.

The sidebar, route and active indicator pick it up automatically.
