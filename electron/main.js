const { app, BrowserWindow, Menu, ipcMain, protocol, shell } = require('electron')
const { execFile } = require('node:child_process')
const crypto = require('node:crypto')
const dns = require('node:dns')
// Some networks resolve Mojang/Adoptium to IPv6 addresses that time out.
dns.setDefaultResultOrder('ipv4first')
const fs = require('node:fs')
const path = require('node:path')
const { Readable } = require('node:stream')

const ROOT = path.join(__dirname, '..')
const SRC_DIR = path.join(ROOT, 'src')
const RESOURCES_DIR = path.join(ROOT, 'resources')
const ICON = path.join(RESOURCES_DIR, 'logo.png')
const APP_URL = 'app://fcraft/src/index.html'

// Profile data lives outside src/ and resources/ so it is never served by app://.
const userPaths = () => {
  const dir = path.join(app.getPath('userData'), 'users')
  return { dir, file: path.join(dir, 'user.json') }
}

const JAVA_URL =
  'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jre/hotspot/normal/eclipse'
const javaPaths = () => {
  const dir = path.join(app.getPath('userData'), 'java')
  return {
    dir,
    zip: path.join(dir, 'jre.zip'),
    info: path.join(dir, 'installed.json')
  }
}

const WALLS_FILE = path.join(ROOT, 'walls.json')
const WALLPAPERS_DIR = path.join(app.getPath('userData'), 'wallpapers')

const MINECRAFT_MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest.json'
const minecraftPaths = () => {
  const dir = path.join(app.getPath('userData'), 'minecraft')
  return {
    dir,
    versions: path.join(dir, 'versions'),
    info: path.join(dir, 'installed.json')
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
}

// The renderer is plain HTML/CSS/JS loaded from a privileged app:// scheme so
// relative paths, fetch() and media streaming all behave like a normal origin.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true
    }
  },
  {
    scheme: 'wallpaper',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true
    }
  }
])

const isInside = (target, dir) => target === dir || target.startsWith(dir + path.sep)

// Only src/ and resources/ are exposed; nothing else in the project is reachable.
async function handleAppRequest(request) {
  let filePath

  try {
    const { pathname } = new URL(request.url)
    filePath = path.normalize(path.join(ROOT, decodeURIComponent(pathname)))
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  if (!isInside(filePath, SRC_DIR) && !isInside(filePath, RESOURCES_DIR)) {
    return new Response('Not found', { status: 404 })
  }

  let stats

  try {
    stats = await fs.promises.stat(filePath)
  } catch {
    return new Response('Not found', { status: 404 })
  }

  if (!stats.isFile()) return new Response('Not found', { status: 404 })

  const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
  const range = request.headers.get('range')
  const match = range ? /bytes=(\d*)-(\d*)/.exec(range) : null

  // Range support is required for reliable <video> playback (and seeking).
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : 0
    const requestedEnd = match[2] ? Number(match[2]) : stats.size - 1
    const end = Math.min(requestedEnd, stats.size - 1)

    if (start > end || start >= stats.size) {
      return new Response('Range not satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${stats.size}` }
      })
    }

    return new Response(Readable.toWeb(fs.createReadStream(filePath, { start, end })), {
      status: 206,
      headers: {
        'Content-Type': type,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes'
      }
    })
  }

  return new Response(Readable.toWeb(fs.createReadStream(filePath)), {
    status: 200,
    headers: {
      'Content-Type': type,
      'Content-Length': String(stats.size),
      'Accept-Ranges': 'bytes'
    }
  })
}

// Cached wallpapers are served from userData through a dedicated scheme so the
// renderer can stream them like a normal video without exposing the filesystem.
async function handleWallpaperRequest(request) {
  let name

  try {
    name = path.basename(decodeURIComponent(new URL(request.url).pathname))
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  if (!/^[a-f0-9]{20}\.mp4$/i.test(name)) {
    return new Response('Not found', { status: 404 })
  }

  const filePath = path.join(WALLPAPERS_DIR, name)
  let stats

  try {
    stats = await fs.promises.stat(filePath)
  } catch {
    return new Response('Not found', { status: 404 })
  }

  if (!stats.isFile()) return new Response('Not found', { status: 404 })

  const range = request.headers.get('range')
  const match = range ? /bytes=(\d*)-(\d*)/.exec(range) : null

  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : 0
    const requestedEnd = match[2] ? Number(match[2]) : stats.size - 1
    const end = Math.min(requestedEnd, stats.size - 1)

    if (start > end || start >= stats.size) {
      return new Response('Range not satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${stats.size}` }
      })
    }

    return new Response(Readable.toWeb(fs.createReadStream(filePath, { start, end })), {
      status: 206,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes'
      }
    })
  }

  return new Response(Readable.toWeb(fs.createReadStream(filePath)), {
    status: 200,
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(stats.size),
      'Accept-Ranges': 'bytes'
    }
  })
}

function errorPage(message) {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fcraft Launcher</title>
    <style>
      html, body { height: 100%; margin: 0; }
      body {
        display: grid;
        place-items: center;
        background: #0b0910;
        color: #f4f1fa;
        font-family: "Segoe UI", system-ui, sans-serif;
        -webkit-app-region: drag;
      }
      .card { max-width: 460px; padding: 32px; text-align: center; }
      h1 { margin: 0 0 10px; font-size: 22px; }
      p { margin: 0; color: #9a93aa; font-size: 13px; line-height: 1.6; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Could not load the launcher</h1>
      <p>${message}</p>
    </div>
  </body>
</html>`

  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: '#0b0910',
    title: 'Fcraft Launcher',
    icon: ICON,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      autoplayPolicy: 'no-user-gesture-required'
    }
  })

  win.once('ready-to-show', () => {
    win.maximize()
    win.show()
  })

  let fallbackShown = false

  win.webContents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (!isMainFrame || fallbackShown || code === -3) return
    fallbackShown = true
    win.show()
    win.loadURL(errorPage(description || 'Unknown error'))
  })

  win.loadURL(APP_URL)

  // Open external links in the user's browser instead of inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

// ---- local user profile -------------------------------------------------

async function readUser() {
  try {
    const { file } = userPaths()
    const data = JSON.parse(await fs.promises.readFile(file, 'utf8'))
    return typeof data.username === 'string' && data.username.trim()
      ? { username: data.username }
      : null
  } catch {
    return null
  }
}

async function saveUser(username) {
  const name = String(username || '').trim().slice(0, 32)
  if (!name) return null

  const record = {
    username: name,
    updatedAt: new Date().toISOString()
  }

  const { dir, file } = userPaths()
  await fs.promises.mkdir(dir, { recursive: true })
  await fs.promises.writeFile(file, JSON.stringify(record, null, 2) + '\n', 'utf8')
  return record
}

async function clearUser() {
  try {
    await fs.promises.unlink(userPaths().file)
  } catch {
    // Already gone — nothing to clear.
  }
  return true
}

ipcMain.handle('user:get', () => readUser())
ipcMain.handle('user:save', (_event, username) => saveUser(username))
ipcMain.handle('user:clear', () => clearUser())

// ---- Java runtime -------------------------------------------------------

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function javaVersion(exe) {
  return new Promise((resolve) => {
    execFile(
      exe,
      ['-version'],
      { timeout: 6000, windowsHide: true },
      (error, stdout, stderr) => {
        const text = `${stderr || ''}${stdout || ''}`
        if (error && !text) return resolve(null)
        const match = /version\s+"([^"]+)"/.exec(text)
        resolve(match ? match[1] : text.split('\n')[0].trim() || null)
      }
    )
  })
}

async function findJavaExe(root, depth = 0) {
  if (depth > 4) return null

  let entries
  try {
    entries = await fs.promises.readdir(root, { withFileTypes: true })
  } catch {
    return null
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const dir = path.join(root, entry.name)
    const exe = path.join(dir, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
    if (fs.existsSync(exe)) return exe
    const nested = await findJavaExe(dir, depth + 1)
    if (nested) return nested
  }

  return null
}

async function checkJava() {
  const { info } = javaPaths()

  try {
    const saved = JSON.parse(await fs.promises.readFile(info, 'utf8'))
    if (saved.path && fs.existsSync(saved.path)) {
      const version = await javaVersion(saved.path)
      return {
        installed: true,
        version: version || saved.version || '21',
        path: saved.path,
        source: 'launcher'
      }
    }
  } catch {
    // No launcher-managed Java yet.
  }

  if (process.env.JAVA_HOME) {
    const exe = path.join(
      process.env.JAVA_HOME,
      'bin',
      process.platform === 'win32' ? 'java.exe' : 'java'
    )
    if (fs.existsSync(exe)) {
      const version = await javaVersion(exe)
      if (version) return { installed: true, version, path: exe, source: 'system' }
    }
  }

  const version = await javaVersion('java')
  if (version) return { installed: true, version, path: 'java', source: 'system' }

  if (process.platform === 'win32') {
    const located = await new Promise((resolve) => {
      execFile('where', ['java'], { windowsHide: true }, (error, stdout) => {
        resolve(error ? null : stdout.split(/\r?\n/)[0].trim() || null)
      })
    })
    if (located) {
      const found = await javaVersion(located)
      if (found) return { installed: true, version: found, path: located, source: 'system' }
    }
  }

  return { installed: false, version: null, path: null, source: null }
}

function javaProgress(sender, percent, stage, detail) {
  try {
    sender.send('java:progress', { percent, stage, detail })
  } catch {
    // The window may have closed mid-install.
  }
}

let javaInstallPromise = null

async function installJava(sender) {
  if (javaInstallPromise) return javaInstallPromise

  javaInstallPromise = doInstallJava(sender).finally(() => {
    javaInstallPromise = null
  })
  return javaInstallPromise
}

async function doInstallJava(sender) {
  if (process.platform !== 'win32') {
    throw new Error('Automatic Java installation is only available on Windows.')
  }

  const { dir, zip, info } = javaPaths()
  await fs.promises.mkdir(dir, { recursive: true })
  javaProgress(sender, 2, 'Downloading Java', 'Fetching Temurin 21 JRE')

  const response = await fetch(JAVA_URL)
  if (!response.ok) throw new Error(`Download failed (${response.status})`)
  if (!response.body) throw new Error('Empty download response')

  const total = Number(response.headers.get('content-length')) || 0
  const writer = fs.createWriteStream(zip)
  let received = 0

  await new Promise((resolve, reject) => {
    const stream = Readable.fromWeb(response.body)
    stream.on('data', (chunk) => {
      received += chunk.length
      const percent = total
        ? Math.min(90, Math.round((received / total) * 90))
        : Math.min(90, 2 + Math.floor(received / 1e6))
      const size = total ? `${(total / 1048576).toFixed(1)} MB` : '?'
      javaProgress(
        sender,
        percent,
        'Downloading Java',
        `${(received / 1048576).toFixed(1)} / ${size}`
      )
    })
    stream.on('error', reject)
    writer.on('error', reject)
    writer.on('finish', resolve)
    stream.pipe(writer)
  })

  javaProgress(sender, 93, 'Extracting Java', 'Unpacking runtime')

  const quote = (value) => `'${value.replace(/'/g, "''")}'`
  const command = `Expand-Archive -LiteralPath ${quote(zip)} -DestinationPath ${quote(dir)} -Force`

  await new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', command],
      { windowsHide: true, timeout: 180000 },
      (error, stdout, stderr) => {
        if (error) reject(new Error(stderr || error.message))
        else resolve()
      }
    )
  })

  javaProgress(sender, 97, 'Verifying Java', 'Checking installation')

  const exe = await findJavaExe(dir)
  if (!exe) throw new Error('Java executable was not found after extraction.')

  const version = await javaVersion(exe)
  await fs.promises.writeFile(
    info,
    JSON.stringify(
      { path: exe, version: version || '21', installedAt: new Date().toISOString() },
      null,
      2
    )
  )
  await fs.promises.rm(zip, { force: true })

  javaProgress(sender, 100, 'Java installed', version || 'Temurin 21')
  return { installed: true, version: version || '21', path: exe, source: 'launcher' }
}

async function uninstallJava(sender) {
  const { dir } = javaPaths()
  javaProgress(sender, 5, 'Uninstalling Java', 'Preparing removal')
  await pause(120)

  await fs.promises.rm(dir, { recursive: true, force: true })

  javaProgress(sender, 92, 'Verifying removal', 'Checking installation')
  await pause(120)
  javaProgress(sender, 100, 'Java uninstalled', 'Done')
  return true
}

ipcMain.handle('java:check', () => checkJava())
ipcMain.handle('java:install', (event) => installJava(event.sender))
ipcMain.handle('java:uninstall', (event) => uninstallJava(event.sender))

// ---- Minecraft client --------------------------------------------------

async function checkMinecraft() {
  const { info } = minecraftPaths()

  try {
    const saved = JSON.parse(await fs.promises.readFile(info, 'utf8'))
    if (saved.path && fs.existsSync(saved.path)) {
      return {
        installed: true,
        version: saved.version || 'Unknown',
        path: saved.path,
        source: 'launcher'
      }
    }
  } catch {
    // No launcher-managed Minecraft yet.
  }

  if (process.platform === 'win32' && process.env.APPDATA) {
    const root = path.join(process.env.APPDATA, '.minecraft', 'versions')
    let entries
    try {
      entries = await fs.promises.readdir(root, { withFileTypes: true })
    } catch {
      entries = []
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const jar = path.join(root, entry.name, `${entry.name}.jar`)
      if (fs.existsSync(jar)) {
        return { installed: true, version: entry.name, path: jar, source: 'system' }
      }
    }
  }

  return { installed: false, version: null, path: null, source: null }
}

function minecraftProgress(sender, percent, stage, detail) {
  try {
    sender.send('minecraft:progress', { percent, stage, detail })
  } catch {
    // The window may have closed mid-install.
  }
}

let minecraftInstallPromise = null

async function installMinecraft(sender) {
  if (minecraftInstallPromise) return minecraftInstallPromise

  minecraftInstallPromise = doInstallMinecraft(sender).finally(() => {
    minecraftInstallPromise = null
  })
  return minecraftInstallPromise
}

async function doInstallMinecraft(sender) {
  const { dir, versions, info } = minecraftPaths()
  await fs.promises.mkdir(dir, { recursive: true })

  minecraftProgress(sender, 2, 'Checking versions', 'Fetching Mojang version list')
  const manifestResponse = await fetch(MINECRAFT_MANIFEST_URL)
  if (!manifestResponse.ok) throw new Error(`Version list failed (${manifestResponse.status})`)
  const manifest = await manifestResponse.json()

  const version = manifest?.latest?.release
  const entry = manifest?.versions?.find((item) => item.id === version)
  if (!entry) throw new Error('Could not find the latest Minecraft version.')

  minecraftProgress(sender, 5, 'Reading version info', `Minecraft ${version}`)
  const metaResponse = await fetch(entry.url)
  if (!metaResponse.ok) throw new Error(`Version info failed (${metaResponse.status})`)
  const meta = await metaResponse.json()
  const client = meta?.downloads?.client
  if (!client?.url) throw new Error('This version has no downloadable client.')

  const versionDir = path.join(versions, version)
  await fs.promises.mkdir(versionDir, { recursive: true })
  const jar = path.join(versionDir, 'client.jar')

  const response = await fetch(client.url)
  if (!response.ok) throw new Error(`Download failed (${response.status})`)
  if (!response.body) throw new Error('Empty download response')

  const total = Number(response.headers.get('content-length')) || 0
  const writer = fs.createWriteStream(jar)
  let received = 0

  await new Promise((resolve, reject) => {
    const stream = Readable.fromWeb(response.body)
    stream.on('data', (chunk) => {
      received += chunk.length
      const percent = total
        ? 5 + Math.min(85, Math.round((received / total) * 85))
        : 5 + Math.min(85, Math.floor(received / 1e6))
      const size = total ? `${(total / 1048576).toFixed(1)} MB` : '?'
      minecraftProgress(
        sender,
        percent,
        'Downloading Minecraft',
        `${(received / 1048576).toFixed(1)} / ${size}`
      )
    })
    stream.on('error', reject)
    writer.on('error', reject)
    writer.on('finish', resolve)
    stream.pipe(writer)
  })

  minecraftProgress(sender, 95, 'Verifying Minecraft', 'Checking client file')
  const stat = await fs.promises.stat(jar)
  if (!stat.size) throw new Error('The downloaded Minecraft client is empty.')

  await fs.promises.writeFile(
    info,
    JSON.stringify(
      { version, path: jar, installedAt: new Date().toISOString() },
      null,
      2
    )
  )

  minecraftProgress(sender, 100, 'Minecraft installed', version)
  return { installed: true, version, path: jar, source: 'launcher' }
}

async function uninstallMinecraft(sender, target) {
  const { dir } = minecraftPaths()
  minecraftProgress(sender, 5, 'Uninstalling Minecraft', 'Preparing removal')
  await pause(120)

  await fs.promises.rm(dir, { recursive: true, force: true })
  minecraftProgress(sender, 45, 'Uninstalling Minecraft', 'Removing launcher copy')
  await pause(120)

  // A detected system install lives in %APPDATA%/.minecraft/versions/<version>.
  // Only remove that one version folder, and only after validating the path,
  // so saves, mods and other versions are left alone.
  if (target?.source === 'system' && target.path && process.platform === 'win32' && process.env.APPDATA) {
    const versionsRoot = path.resolve(
      path.join(process.env.APPDATA, '.minecraft', 'versions')
    )
    const versionDir = path.dirname(path.resolve(target.path))
    const relative = path.relative(versionsRoot, versionDir)

    if (
      relative &&
      !relative.startsWith('..') &&
      !path.isAbsolute(relative) &&
      !relative.includes(path.sep)
    ) {
      await fs.promises.rm(versionDir, { recursive: true, force: true })
      minecraftProgress(sender, 75, 'Uninstalling Minecraft', 'Removing version folder')
    }
  }

  minecraftProgress(sender, 92, 'Verifying removal', 'Checking installation')
  await pause(120)
  minecraftProgress(sender, 100, 'Minecraft uninstalled', 'Done')
  return true
}

ipcMain.handle('minecraft:check', () => checkMinecraft())
ipcMain.handle('minecraft:install', (event) => installMinecraft(event.sender))
ipcMain.handle('minecraft:uninstall', (event, info) => uninstallMinecraft(event.sender, info))

// ---- wallpapers ---------------------------------------------------------

ipcMain.handle('walls:list', async () => {
  try {
    const data = JSON.parse(await fs.promises.readFile(WALLS_FILE, 'utf8'))
    if (!Array.isArray(data)) return []
    return data
      .filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim()))
      .map((url) => url.trim())
  } catch {
    return []
  }
})

function wallpaperFileName(url) {
  return `${crypto.createHash('sha256').update(url).digest('hex').slice(0, 20)}.mp4`
}

function wallpaperProgress(sender, url, percent) {
  try {
    sender.send('walls:progress', { url, percent })
  } catch {
    // The window may have closed mid-download.
  }
}

const wallpaperDownloads = new Map()
let wallpaperQueue = Promise.resolve()

// Downloads are deliberately sequential so one large video never starves the UI.
function queueWallpaper(task) {
  const run = wallpaperQueue.then(task, task)
  wallpaperQueue = run.catch(() => {})
  return run
}

async function ensureWallpaper(sender, url) {
  const clean = String(url || '').trim()
  if (!/^https?:\/\//i.test(clean)) throw new Error('Invalid wallpaper URL.')

  const name = wallpaperFileName(clean)
  const target = path.join(WALLPAPERS_DIR, name)

  try {
    const stat = await fs.promises.stat(target)
    if (stat.isFile() && stat.size > 0) {
      return { url: `wallpaper://local/${name}`, cached: true }
    }
  } catch {
    // Not cached yet.
  }

  if (wallpaperDownloads.has(clean)) return wallpaperDownloads.get(clean)

  const task = queueWallpaper(async () => {
    await fs.promises.mkdir(WALLPAPERS_DIR, { recursive: true })
    wallpaperProgress(sender, clean, 2)

    const response = await fetch(clean)
    if (!response.ok) throw new Error(`Download failed (${response.status})`)
    if (!response.body) throw new Error('Empty download response')

    const total = Number(response.headers.get('content-length')) || 0
    const partial = `${target}.part`
    const writer = fs.createWriteStream(partial)
    let received = 0

    await new Promise((resolve, reject) => {
      const stream = Readable.fromWeb(response.body)
      stream.on('data', (chunk) => {
        received += chunk.length
        const percent = total
          ? Math.min(99, Math.round((received / total) * 99))
          : Math.min(99, 2 + Math.floor(received / 1e6))
        wallpaperProgress(sender, clean, percent)
      })
      stream.on('error', reject)
      writer.on('error', reject)
      writer.on('finish', resolve)
      stream.pipe(writer)
    })

    await fs.promises.rename(partial, target)
    wallpaperProgress(sender, clean, 100)
    return { url: `wallpaper://local/${name}`, cached: false }
  })().finally(() => wallpaperDownloads.delete(clean))

  wallpaperDownloads.set(clean, task)
  return task
}

ipcMain.handle('walls:ensure', (event, url) => ensureWallpaper(event.sender, url))

ipcMain.handle('walls:status', (_event, urls) => {
  const list = Array.isArray(urls) ? urls : []
  return list.map((url) => {
    if (typeof url !== 'string' || !url.trim()) return false
    try {
      const stat = fs.statSync(path.join(WALLPAPERS_DIR, wallpaperFileName(url.trim())))
      return stat.isFile() && stat.size > 0
    } catch {
      return false
    }
  })
})

ipcMain.handle('walls:cacheInfo', async () => {
  try {
    const entries = await fs.promises.readdir(WALLPAPERS_DIR, { withFileTypes: true })
    let count = 0
    let bytes = 0

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.mp4')) continue
      const stat = await fs.promises.stat(path.join(WALLPAPERS_DIR, entry.name))
      bytes += stat.size
      count += 1
    }

    return { count, bytes }
  } catch {
    return { count: 0, bytes: 0 }
  }
})

ipcMain.handle('walls:clearCache', async () => {
  if (wallpaperDownloads.size) {
    throw new Error('Wait for wallpaper downloads to finish before clearing the cache.')
  }

  await fs.promises.rm(WALLPAPERS_DIR, { recursive: true, force: true })
  return true
})

// ---- local worlds -------------------------------------------------------

const WORLDS_DIR = path.join(ROOT, 'worlds')

function validWorldName(value) {
  const name = String(value || '').trim()
  if (!name || name.length > 48) return null
  if (name === '.' || name === '..') return null
  if (/[\\/:*?"<>|]/.test(name)) return null
  return name
}

ipcMain.handle('worlds:list', async () => {
  try {
    await fs.promises.mkdir(WORLDS_DIR, { recursive: true })
    const entries = await fs.promises.readdir(WORLDS_DIR, { withFileTypes: true })
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b))
  } catch {
    return []
  }
})

ipcMain.handle('worlds:create', async (_event, value) => {
  const name = validWorldName(value)
  if (!name) throw new Error('Enter a valid world name.')

  await fs.promises.mkdir(WORLDS_DIR, { recursive: true })

  try {
    await fs.promises.mkdir(path.join(WORLDS_DIR, name))
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('A world with that name already exists.')
    throw error
  }

  return name
})

ipcMain.handle('worlds:delete', async (_event, value) => {
  const name = validWorldName(value)
  if (!name) throw new Error('Enter a valid world name.')

  await fs.promises.rm(path.join(WORLDS_DIR, name), { recursive: true, force: true })
  return name
})

ipcMain.handle('app:info', () => ({
  name: app.getName(),
  version: app.getVersion(),
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  node: process.versions.node,
  platform: process.platform
}))

const windowFrom = (event) => BrowserWindow.fromWebContents(event.sender)

ipcMain.handle('window:minimize', (event) => {
  windowFrom(event)?.minimize()
})

ipcMain.handle('window:toggle-maximize', (event) => {
  const win = windowFrom(event)
  if (!win) return false
  if (win.isMaximized()) win.unmaximize()
  else win.maximize()
  return win.isMaximized()
})

ipcMain.handle('window:close', (event) => {
  windowFrom(event)?.close()
})

app.setAppUserModelId('com.fcraft.launcher')

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  protocol.handle('app', handleAppRequest)
  protocol.handle('wallpaper', handleWallpaperRequest)
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
