const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  protocol,
  shell,
  nativeImage,
  dialog,
  safeStorage
} = require('electron')
const { execFile, spawn } = require('node:child_process')
const crypto = require('node:crypto')
const dns = require('node:dns')
// Some networks resolve Mojang/Adoptium to IPv6 addresses that time out.
dns.setDefaultResultOrder('ipv4first')
const fs = require('node:fs')
const path = require('node:path')
const { Readable } = require('node:stream')
const { ScreenshotManager } = require('./screenshot-manager')
const { WorldManager } = require('./world-manager')

const ROOT = path.join(__dirname, '..')
const SRC_DIR = path.join(ROOT, 'src')
const RESOURCES_DIR = path.join(ROOT, 'resources')
const ICON = path.join(RESOURCES_DIR, 'logo.png')
const APP_URL = 'app://fcraft/src/index.html'

// GitHub identity lives outside src/ and resources/ so it is never served by app://.
// The token is encrypted with Electron safeStorage, not stored as JSON.
const AUTH_DIR = path.join(app.getPath('userData'), 'auth')
const AUTH_FILE = path.join(AUTH_DIR, 'github.token')
const LEGACY_USER_FILE = path.join(app.getPath('userData'), 'users', 'user.json')

const javaUrl = (major = 25) =>
  `https://api.adoptium.net/v3/binary/latest/${major}/ga/windows/x64/jre/hotspot/normal/eclipse`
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
const screenshotsDir = () => path.join(minecraftPaths().dir, 'game', 'screenshots')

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

// ---- GitHub token identity ----------------------------------------------

let authSession = null

const authPayload = (session) =>
  session
    ? {
        login: session.login,
        id: session.id,
        name: session.name,
        avatarUrl: session.avatarUrl,
        token: session.token,
        validatedAt: session.validatedAt
      }
    : null

async function validateGithubToken(token) {
  const value = String(token || '').trim()
  if (!value) throw new Error('Enter a GitHub access token.')

  let response
  try {
    response = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${value}`,
        'User-Agent': 'FCRAFT',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      signal: AbortSignal.timeout(10000)
    })
  } catch {
    throw new Error('Could not reach GitHub. Check your connection.')
  }

  if (!response.ok) {
    if (response.status === 401) throw new Error('GitHub rejected that token.')
    if (response.status === 403) {
      throw new Error('GitHub rate limit reached or this token is blocked.')
    }
    throw new Error(`GitHub validation failed (${response.status}).`)
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('GitHub returned an unexpected response.')
  }

  if (!data || typeof data.login !== 'string' || !data.login.trim()) {
    throw new Error('GitHub did not return an account.')
  }

  return {
    login: data.login,
    id: data.id,
    name: typeof data.name === 'string' && data.name.trim() ? data.name : data.login,
    avatarUrl: typeof data.avatar_url === 'string' ? data.avatar_url : '',
    token: value,
    validatedAt: new Date().toISOString()
  }
}

async function persistToken(token) {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return false
    const encrypted = await safeStorage.encryptStringAsync(token)
    await fs.promises.mkdir(AUTH_DIR, { recursive: true })
    await fs.promises.writeFile(AUTH_FILE, encrypted.toString('base64'), 'utf8')
    return true
  } catch {
    return false
  }
}

async function decryptStoredToken(raw) {
  const encrypted = Buffer.from(raw, 'base64')
  let decoded = await safeStorage.decryptStringAsync(encrypted)

  if (decoded.shouldReEncrypt) {
    decoded = await safeStorage.decryptStringAsync(encrypted)
    await persistToken(decoded.result)
  }

  return decoded.result
}

async function loadStoredToken() {
  try {
    const raw = (await fs.promises.readFile(AUTH_FILE, 'utf8')).trim()
    if (!raw) return null

    if (await safeStorage.isAsyncEncryptionAvailable()) {
      try {
        return await decryptStoredToken(raw)
      } catch {
        return null
      }
    }

    return raw
  } catch {
    return null
  }
}

async function clearStoredToken() {
  try {
    await fs.promises.unlink(AUTH_FILE)
  } catch {
    // Nothing stored — nothing to clear.
  }
  try {
    await fs.promises.rmdir(AUTH_DIR)
  } catch {
    // Directory still has other files, or is already gone.
  }
}

async function restoreSession() {
  const token = await loadStoredToken()
  if (!token) return null

  try {
    authSession = await validateGithubToken(token)
  } catch {
    // Keep the stored token for the next launch; the user can re-enter it now.
    return null
  }

  return authSession
}

async function removeLegacyUserFile() {
  try {
    await fs.promises.unlink(LEGACY_USER_FILE)
  } catch {
    // Already gone.
  }
  try {
    await fs.promises.rmdir(path.dirname(LEGACY_USER_FILE))
  } catch {
    // Directory still has other files, or is already gone.
  }
}

ipcMain.handle('auth:session', async () => {
  if (!authSession) await restoreSession()
  if (authSession) {
    void screenshotManager.start()
    void worldManager.start()
  }
  return authPayload(authSession)
})
ipcMain.handle('auth:login', async (_event, token) => {
  const session = await validateGithubToken(token)
  authSession = session
  await persistToken(session.token)
  void screenshotManager.start()
  void worldManager.start()
  return authPayload(session)
})
ipcMain.handle('auth:token', () => authSession?.token || null)
ipcMain.handle('auth:logout', async () => {
  screenshotManager.stop()
  worldManager.stop()
  authSession = null
  await clearStoredToken()
  return true
})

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
        version: version || saved.version || '25',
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

async function installJava(sender, major = 25) {
  if (javaInstallPromise) return javaInstallPromise

  javaInstallPromise = doInstallJava(sender, major).finally(() => {
    javaInstallPromise = null
  })
  return javaInstallPromise
}

async function doInstallJava(sender, major = 25) {
  if (process.platform !== 'win32') {
    throw new Error('Automatic Java installation is only available on Windows.')
  }

  const { dir, zip, info } = javaPaths()
  // Replace the launcher-managed runtime so an old major version cannot be
  // picked up first when the new one is extracted.
  await fs.promises.rm(dir, { recursive: true, force: true })
  await fs.promises.mkdir(dir, { recursive: true })
  javaProgress(sender, 2, 'Downloading Java', `Fetching Temurin ${major} JRE`)

  const response = await fetch(javaUrl(major))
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
      { path: exe, version: version || String(major), installedAt: new Date().toISOString() },
      null,
      2
    )
  )
  await fs.promises.rm(zip, { force: true })

  javaProgress(sender, 100, 'Java installed', version || `Temurin ${major}`)
  return { installed: true, version: version || String(major), path: exe, source: 'launcher' }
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

// ---- game launch --------------------------------------------------------

const GAME_OS =
  process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux'
const GAME_ARCH = { x64: 'x86_64', ia32: 'x86', arm64: 'arm64' }[process.arch] || process.arch

function savesDir() {
  return path.join(minecraftPaths().dir, 'game', 'saves')
}

function gamePaths(version) {
  const { dir } = minecraftPaths()
  const gameDir = path.join(dir, 'game')
  return {
    gameDir,
    saves: savesDir(),
    libraries: path.join(dir, 'libraries'),
    natives: path.join(dir, 'natives', version),
    assets: path.join(dir, 'assets'),
    indexes: path.join(dir, 'assets', 'indexes'),
    objects: path.join(dir, 'assets', 'objects')
  }
}

function gameProgress(sender, percent, stage, detail) {
  try {
    sender.send('game:progress', { percent, stage, detail })
  } catch {
    // The window may have closed during a launch.
  }
}

function allowedByRules(rules) {
  if (!rules || !rules.length) return true

  let allowed = false
  for (const rule of rules) {
    const os = rule.os
    let matches = true

    if (os) {
      if (os.name && os.name !== GAME_OS) matches = false
      if (os.arch && os.arch !== GAME_ARCH) matches = false
      if (os.version) {
        const systemVersion = process.getSystemVersion ? process.getSystemVersion() : ''
        if (!new RegExp(os.version).test(systemVersion)) matches = false
      }
    }

    if (matches) allowed = rule.action === 'allow'
  }

  return allowed
}

const fillVars = (value, vars) =>
  String(value).replace(/\$\{([^}]+)\}/g, (_match, key) => vars[key] ?? '')

function flattenArgs(entries, vars) {
  const result = []
  if (!Array.isArray(entries)) return result

  for (const entry of entries) {
    if (typeof entry === 'string') {
      result.push(fillVars(entry, vars))
      continue
    }
    if (!allowedByRules(entry.rules)) continue

    if (typeof entry.value === 'string') result.push(fillVars(entry.value, vars))
    else if (Array.isArray(entry.value))
      entry.value.forEach((value) => result.push(fillVars(value, vars)))
  }

  return result
}

async function fileMatches(target, size, sha1) {
  try {
    const stat = await fs.promises.stat(target)
    if (!stat.isFile()) return false
    if (size && stat.size !== size) return false
    if (!sha1) return true

    const hash = crypto.createHash('sha1')
    for await (const chunk of fs.createReadStream(target)) hash.update(chunk)
    return hash.digest('hex') === sha1
  } catch {
    return false
  }
}

async function downloadFile(url, target, options = {}) {
  if (await fileMatches(target, options.size, options.sha1)) return false

  await fs.promises.mkdir(path.dirname(target), { recursive: true })
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`)
  if (!response.body) throw new Error(`Empty download response: ${url}`)

  const partial = `${target}.part`
  const writer = fs.createWriteStream(partial)
  const hash = options.sha1 ? crypto.createHash('sha1') : null
  let received = 0

  await new Promise((resolve, reject) => {
    const stream = Readable.fromWeb(response.body)
    stream.on('data', (chunk) => {
      received += chunk.length
      if (hash) hash.update(chunk)
    })
    stream.on('error', reject)
    writer.on('error', reject)
    writer.on('finish', resolve)
    stream.pipe(writer)
  })

  if (options.size && received !== options.size) {
    await fs.promises.rm(partial, { force: true })
    throw new Error(`Incomplete download: ${path.basename(target)}`)
  }
  if (hash && hash.digest('hex') !== options.sha1) {
    await fs.promises.rm(partial, { force: true })
    throw new Error(`Checksum mismatch: ${path.basename(target)}`)
  }

  await fs.promises.rename(partial, target)
  return true
}

async function runPool(items, limit, worker) {
  let index = 0
  const results = new Array(items.length)

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (index < items.length) {
        const current = index++
        results[current] = await worker(items[current])
      }
    })
  )

  return results
}

const psQuote = (value) => `'${String(value).replace(/'/g, "''")}'`

async function copyNativeFiles(from, to) {
  const entries = await fs.promises.readdir(from, { withFileTypes: true })

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (entry.name === 'META-INF') continue
      const nextFrom = path.join(from, entry.name)
      const nextTo = path.join(to, entry.name)
      await fs.promises.mkdir(nextTo, { recursive: true })
      await copyNativeFiles(nextFrom, nextTo)
    } else if (entry.isFile() && !entry.name.endsWith('.sha1')) {
      await fs.promises.copyFile(path.join(from, entry.name), path.join(to, entry.name))
    }
  }
}

async function extractNativeJar(jar, nativesDir) {
  const marker = path.join(nativesDir, `${path.basename(jar, '.jar')}.ok`)
  if (fs.existsSync(marker)) return

  await fs.promises.mkdir(nativesDir, { recursive: true })
  const temp = path.join(nativesDir, `.tmp-${crypto.randomUUID()}`)
  const zip = path.join(temp, 'native.zip')
  const out = path.join(temp, 'out')
  await fs.promises.mkdir(temp, { recursive: true })
  await fs.promises.copyFile(jar, zip)

  const command = `Expand-Archive -LiteralPath ${psQuote(zip)} -DestinationPath ${psQuote(out)} -Force`
  await new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', command],
      { windowsHide: true, timeout: 120000 },
      (error, _stdout, stderr) => {
        if (error) reject(new Error(stderr || error.message))
        else resolve()
      }
    )
  })

  // Newer versions look in <natives>/java via -Djava.library.path; older ones
  // use the root. Populating both keeps either layout working.
  await copyNativeFiles(out, nativesDir)
  await copyNativeFiles(out, path.join(nativesDir, 'java'))
  await fs.promises.mkdir(path.join(nativesDir, 'jna'), { recursive: true })
  await fs.promises.mkdir(path.join(nativesDir, 'lwjgl'), { recursive: true })
  await fs.promises.mkdir(path.join(nativesDir, 'netty'), { recursive: true })
  await fs.promises.rm(temp, { recursive: true, force: true })
  await fs.promises.writeFile(marker, 'ok')
}

async function getVersionMeta(version) {
  const { versions } = minecraftPaths()
  const cached = path.join(versions, version, 'version.json')

  try {
    return JSON.parse(await fs.promises.readFile(cached, 'utf8'))
  } catch {
    // Fetch a fresh copy below.
  }

  if (process.platform === 'win32' && process.env.APPDATA) {
    try {
      const system = path.join(
        process.env.APPDATA,
        '.minecraft',
        'versions',
        version,
        `${version}.json`
      )
      return JSON.parse(await fs.promises.readFile(system, 'utf8'))
    } catch {
      // Not a system install with a local version file.
    }
  }

  const manifestResponse = await fetch(MINECRAFT_MANIFEST_URL)
  if (!manifestResponse.ok) throw new Error(`Version list failed (${manifestResponse.status})`)
  const manifest = await manifestResponse.json()
  const entry = manifest?.versions?.find((item) => item.id === version)
  if (!entry) throw new Error(`Minecraft ${version} is not available.`)

  const metaResponse = await fetch(entry.url)
  if (!metaResponse.ok) throw new Error(`Version info failed (${metaResponse.status})`)
  const meta = await metaResponse.json()

  await fs.promises.mkdir(path.dirname(cached), { recursive: true })
  await fs.promises.writeFile(cached, JSON.stringify(meta))
  return meta
}

async function ensureGameFiles(sender, meta, version, paths) {
  const libraries = (meta.libraries || []).filter((library) => allowedByRules(library.rules))
  const nativeJars = []
  let done = 0

  const libraryTotal = Math.max(1, libraries.length)
  gameProgress(sender, 6, 'Downloading libraries', `0/${libraries.length}`)
  await runPool(libraries, 8, async (library) => {
    const artifact = library.downloads?.artifact
    if (artifact?.path && artifact.url) {
      await downloadFile(artifact.url, path.join(paths.libraries, artifact.path), {
        size: artifact.size,
        sha1: artifact.sha1
      })
    }

    const classifiers = library.downloads?.classifiers
    if (classifiers) {
      const key =
        (library.natives && library.natives[GAME_OS]) ||
        Object.keys(classifiers).find((name) => name.startsWith(`natives-${GAME_OS}`))

      if (key && classifiers[key]) {
        const jar = path.join(paths.libraries, classifiers[key].path)
        await downloadFile(classifiers[key].url, jar, {
          size: classifiers[key].size,
          sha1: classifiers[key].sha1
        })
        nativeJars.push(jar)
      }
    }

    done += 1
    if (done % 5 === 0 || done === libraries.length) {
      gameProgress(sender, 6 + Math.round((done / libraryTotal) * 12), 'Downloading libraries', `${done}/${libraries.length}`)
    }
  })

  if (nativeJars.length) {
    for (let i = 0; i < nativeJars.length; i += 1) {
      await extractNativeJar(nativeJars[i], paths.natives)
      gameProgress(sender, 18 + Math.round(((i + 1) / nativeJars.length) * 10), 'Preparing natives', `${i + 1}/${nativeJars.length}`)
    }
  }

  const assetIndex = meta.assetIndex
  if (assetIndex?.url) {
    const indexPath = path.join(paths.indexes, `${assetIndex.id}.json`)
    await downloadFile(assetIndex.url, indexPath, {
      size: assetIndex.size,
      sha1: assetIndex.sha1
    })

    const index = JSON.parse(await fs.promises.readFile(indexPath, 'utf8'))
    const objects = Object.entries(index.objects || {})
    const assetTotal = Math.max(1, objects.length)
    let assetDone = 0
    let lastUpdate = 0

    gameProgress(sender, 30, 'Downloading assets', `${objects.length} files`)
    await runPool(objects, 12, async ([, asset]) => {
      const prefix = asset.hash.slice(0, 2)
      await downloadFile(`https://resources.download.minecraft.net/${prefix}/${asset.hash}`, path.join(paths.objects, prefix, asset.hash), {
        size: asset.size
      })

      assetDone += 1
      const now = Date.now()
      if (now - lastUpdate > 200 || assetDone === objects.length) {
        lastUpdate = now
        gameProgress(sender, 30 + Math.round((assetDone / assetTotal) * 55), 'Downloading assets', `${assetDone}/${objects.length}`)
      }
    })
  }

  return libraries
    .map((library) => library.downloads?.artifact?.path)
    .filter(Boolean)
    .map((relative) => path.join(paths.libraries, relative))
}

function offlineUuid(username) {
  const digest = crypto.createHash('md5').update(`OfflinePlayer:${username}`).digest()
  digest[6] = (digest[6] & 0x0f) | 0x30
  digest[8] = (digest[8] & 0x3f) | 0x80
  const hex = digest.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

async function launchGame(sender, playerName) {
  gameProgress(sender, 1, 'Checking runtime', 'Java and Minecraft')
  const mc = await checkMinecraft()
  if (!mc.installed) throw new Error('Minecraft is not installed. Install it from Settings first.')

  const meta = await getVersionMeta(mc.version)
  const requiredJava = Number(meta.javaVersion?.majorVersion) || 8
  let java = await checkJava()
  const javaMajor = parseInt(String(java.version || '0'), 10) || 0

  if (!java.installed || javaMajor < requiredJava) {
    gameProgress(sender, 2, 'Updating Java', `Minecraft ${mc.version} needs Java ${requiredJava}`)
    java = await installJava(sender, Math.max(requiredJava, 21))
  }

  const paths = gamePaths(mc.version)
  await fs.promises.mkdir(paths.gameDir, { recursive: true })

  const libraryJars = await ensureGameFiles(sender, meta, mc.version, paths)

  gameProgress(sender, 90, 'Preparing game', mc.version)

  const player = String(playerName || 'Player').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16) || 'Player'
  const classpath = [mc.path, ...libraryJars].join(path.delimiter)
  const vars = {
    natives_directory: paths.natives,
    library_directory: paths.libraries,
    launcher_name: 'FCRAFT',
    launcher_version: app.getVersion(),
    classpath,
    version_name: mc.version,
    game_directory: paths.gameDir,
    assets_root: paths.assets,
    assets_index_name: meta.assetIndex?.id || mc.version,
    auth_player_name: player,
    auth_uuid: offlineUuid(player),
    auth_access_token: '0',
    auth_xuid: '0',
    clientid: 'fcraft-launcher',
    version_type: 'FCRAFT'
  }

  const jvmArgs = flattenArgs(meta.arguments?.jvm, vars)
  if (!jvmArgs.some((arg) => arg === '-cp' || arg.startsWith('-Djava.class.path='))) {
    jvmArgs.push('-cp', classpath)
  }

  const gameArgs = [
    '--username',
    player,
    '--version',
    mc.version,
    '--gameDir',
    paths.gameDir,
    '--assetsDir',
    paths.assets,
    '--assetIndex',
    vars.assets_index_name,
    '--uuid',
    vars.auth_uuid,
    '--accessToken',
    '0',
    '--userType',
    'legacy',
    '--versionType',
    'FCRAFT'
  ]

  gameProgress(sender, 98, 'Starting Minecraft', mc.version)
  const child = spawn(
    java.path,
    [...jvmArgs, meta.mainClass || 'net.minecraft.client.main.Main', ...gameArgs],
    {
      cwd: paths.gameDir,
      windowsHide: true,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe']
    }
  )

  child.stdout?.resume()
  child.stderr?.resume()
  child.on('error', () => {})
  child.unref()

  // Get the launcher out of the way as soon as the game process starts.
  const win = BrowserWindow.fromWebContents(sender)
  if (win && !win.isDestroyed()) win.minimize()

  gameProgress(sender, 100, 'Minecraft launched', mc.version)
  return { version: mc.version }
}

ipcMain.handle('game:launch', (event, player) => launchGame(event.sender, player))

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
  }).finally(() => wallpaperDownloads.delete(clean))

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

// ---- Minecraft saves ----------------------------------------------------

let worldsWatcher = null
let worldsWatchPromise = null
let worldsWatchTimer = null

function notifyWorldsChanged() {
  for (const win of BrowserWindow.getAllWindows()) {
    try {
      win.webContents.send('worlds:changed')
    } catch {
      // The window may be closing.
    }
  }
}

function notifyWorldSyncStatus(status) {
  for (const win of BrowserWindow.getAllWindows()) {
    try {
      win.webContents.send('worlds:sync-status', status)
    } catch {
      // The window may be closing.
    }
  }
}

const worldManager = new WorldManager({
  getToken: () => authSession?.token || null,
  getOwner: () => authSession?.login || null,
  getDir: savesDir,
  onChange: notifyWorldsChanged,
  onStatus: notifyWorldSyncStatus
})

ipcMain.handle('worlds:sync-status', () => worldManager.statusPayload())
ipcMain.handle('worlds:sync', async () => {
  if (!authSession) throw new Error('Sign in with GitHub to sync worlds.')
  return worldManager.syncNow()
})

function ensureWorldsWatcher() {
  if (worldsWatcher) return Promise.resolve()
  if (worldsWatchPromise) return worldsWatchPromise

  worldsWatchPromise = (async () => {
    const dir = savesDir()
    await fs.promises.mkdir(dir, { recursive: true })
    if (worldsWatcher) return

    try {
      const watcher = fs.watch(
        dir,
        { persistent: true, recursive: process.platform === 'win32' },
        () => {
          clearTimeout(worldsWatchTimer)
          worldsWatchTimer = setTimeout(() => {
            notifyWorldsChanged()
            worldManager.schedulePush()
          }, 200)
        }
      )

      watcher.on('error', () => {
        watcher.close()
        if (worldsWatcher === watcher) worldsWatcher = null
        setTimeout(() => ensureWorldsWatcher().catch(() => {}), 1000)
      })

      worldsWatcher = watcher
    } catch {
      // Watching is best-effort; the list still refreshes when the page opens.
    }
  })().finally(() => {
    worldsWatchPromise = null
  })

  return worldsWatchPromise
}

function validWorldName(value) {
  const name = String(value || '').trim()
  if (!name || name.length > 48) return null
  if (name === '.' || name === '..') return null
  if (/[\\/:*?"<>|]/.test(name)) return null
  return name
}

ipcMain.handle('worlds:list', async () => {
  try {
    await ensureWorldsWatcher()
    const dir = savesDir()
    const entries = await fs.promises.readdir(dir, { withFileTypes: true })
    const worlds = []

    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      if (fs.existsSync(path.join(dir, entry.name, 'level.dat'))) worlds.push(entry.name)
    }

    return worlds.sort((a, b) => a.localeCompare(b))
  } catch {
    return []
  }
})

ipcMain.handle('worlds:delete', async (_event, value) => {
  const name = validWorldName(value)
  if (!name) throw new Error('Enter a valid world name.')

  await fs.promises.rm(path.join(savesDir(), name), { recursive: true, force: true })
  await worldManager.deleteWorld(name)
  return name
})

// ---- screenshots --------------------------------------------------------

let screenshotsWatcher = null
let screenshotsWatchPromise = null
let screenshotsWatchTimer = null

function notifyScreenshotsChanged() {
  for (const win of BrowserWindow.getAllWindows()) {
    try {
      win.webContents.send('screenshots:changed')
    } catch {
      // The window may be closing.
    }
  }
}

function notifyScreenshotStatus(status) {
  for (const win of BrowserWindow.getAllWindows()) {
    try {
      win.webContents.send('screenshots:sync-status', status)
    } catch {
      // The window may be closing.
    }
  }
}

const screenshotManager = new ScreenshotManager({
  getToken: () => authSession?.token || null,
  getOwner: () => authSession?.login || null,
  getDir: screenshotsDir,
  onChange: notifyScreenshotsChanged,
  onStatus: notifyScreenshotStatus
})

ipcMain.handle('screenshots:sync-status', () => screenshotManager.statusPayload())
ipcMain.handle('screenshots:sync', async () => {
  if (!authSession) throw new Error('Sign in with GitHub to sync screenshots.')
  return screenshotManager.syncNow()
})

function ensureScreenshotsWatcher() {
  if (screenshotsWatcher) return Promise.resolve()
  if (screenshotsWatchPromise) return screenshotsWatchPromise

  screenshotsWatchPromise = (async () => {
    const dir = screenshotsDir()
    await fs.promises.mkdir(dir, { recursive: true })
    if (screenshotsWatcher) return

    try {
      const watcher = fs.watch(
        dir,
        { persistent: true, recursive: process.platform === 'win32' },
        () => {
          clearTimeout(screenshotsWatchTimer)
          screenshotsWatchTimer = setTimeout(notifyScreenshotsChanged, 200)
        }
      )

      watcher.on('error', () => {
        watcher.close()
        if (screenshotsWatcher === watcher) screenshotsWatcher = null
        setTimeout(() => ensureScreenshotsWatcher().catch(() => {}), 1000)
      })

      screenshotsWatcher = watcher
    } catch {
      // Watching is best-effort; the page still refreshes when it opens.
    }
  })().finally(() => {
    screenshotsWatchPromise = null
  })

  return screenshotsWatchPromise
}

const screenshotThumbs = new Map()

function screenshotPath(value) {
  const name = String(value || '')
  if (!/^[^\\/]+\.(png|jpe?g|webp)$/i.test(name)) return null

  const dir = screenshotsDir()
  const target = path.resolve(path.join(dir, name))
  return isInside(target, dir) ? target : null
}

ipcMain.handle('screenshots:list', async () => {
  try {
    await ensureScreenshotsWatcher()
    const dir = screenshotsDir()
    const entries = await fs.promises.readdir(dir, { withFileTypes: true })
    const files = []

    for (const entry of entries) {
      if (!entry.isFile() || !/\.(png|jpe?g|webp)$/i.test(entry.name)) continue

      try {
        const filePath = path.join(dir, entry.name)
        const stat = await fs.promises.stat(filePath)
        const key = `${entry.name}:${stat.size}:${stat.mtimeMs}`
        let thumb = screenshotThumbs.get(key)

        if (!thumb) {
          const image = nativeImage.createFromPath(filePath)
          if (image.isEmpty()) continue
          thumb = image.resize({ width: 360 }).toDataURL()
          screenshotThumbs.set(key, thumb)
          if (screenshotThumbs.size > 120) {
            screenshotThumbs.delete(screenshotThumbs.keys().next().value)
          }
        }

        files.push({ name: entry.name, thumb, modified: stat.mtimeMs })
      } catch {
        // Ignore files that disappear or cannot be decoded.
      }
    }

    return files.sort((a, b) => b.modified - a.modified)
  } catch {
    return []
  }
})

ipcMain.handle('screenshots:get', async (_event, value) => {
  const filePath = screenshotPath(value)
  if (!filePath) throw new Error('Invalid screenshot name.')

  const image = nativeImage.createFromPath(filePath)
  if (image.isEmpty()) throw new Error('Screenshot could not be read.')
  return image.toDataURL()
})

ipcMain.handle('screenshots:download', async (event, value) => {
  const source = screenshotPath(value)
  if (!source) throw new Error('Invalid screenshot name.')

  const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
    title: 'Save screenshot',
    defaultPath: path.basename(source),
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  })

  if (result.canceled || !result.filePath) return false
  await fs.promises.copyFile(source, result.filePath)
  return true
})

ipcMain.handle('screenshots:delete', async (_event, value) => {
  const filePath = screenshotPath(value)
  if (!filePath) throw new Error('Invalid screenshot name.')

  await fs.promises.rm(filePath, { force: true })
  const name = path.basename(filePath)
  for (const key of screenshotThumbs.keys()) {
    if (key.startsWith(`${name}:`)) screenshotThumbs.delete(key)
  }
  void screenshotManager.deleteRemote(name)
  return true
})

// ---- patch notes --------------------------------------------------------

const PATCHNOTES_URL =
  'https://api.github.com/repos/forzayt/FCRAFT/commits?sha=main&per_page=12'
const GITHUB_HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'FCRAFT-Launcher',
  'X-GitHub-Api-Version': '2022-11-28'
}
const PATCH_CACHE_MS = 15 * 60 * 1000

let patchCache = null
let patchCacheTime = 0
let patchPromise = null

async function githubFetch(url) {
  const response = await fetch(url, { headers: GITHUB_HEADERS })
  if (!response.ok) throw new Error(`GitHub request failed (${response.status})`)
  return response.json()
}

async function getPatchNotes(force) {
  if (!force && patchCache && Date.now() - patchCacheTime < PATCH_CACHE_MS) return patchCache
  if (patchPromise) return patchPromise

  patchPromise = (async () => {
    try {
      const commits = await githubFetch(PATCHNOTES_URL)
      if (!Array.isArray(commits)) throw new Error('Unexpected GitHub response.')

      const items = await runPool(commits, 4, async (commit) => {
        let detail = null

        try {
          detail = await githubFetch(
            `https://api.github.com/repos/forzayt/FCRAFT/commits/${encodeURIComponent(commit.sha)}`
          )
        } catch {
          // Stats are optional; the list entry still works without them.
        }

        const gitAuthor = commit.commit?.author || {}
        const gitCommitter = commit.commit?.committer || {}
        const authorUser = commit.author || null
        const committerUser = commit.committer || null

        return {
          sha: commit.sha,
          shortSha: String(commit.sha || '').slice(0, 7),
          message: commit.commit?.message || '',
          date: gitCommitter.date || gitAuthor.date || null,
          author: {
            name: gitAuthor.name || 'Unknown',
            login: authorUser?.login || null,
            avatar: authorUser?.avatar_url || null,
            url: authorUser?.html_url || null
          },
          committer: committerUser
            ? {
                name: gitCommitter.name || 'Unknown',
                login: committerUser.login || null,
                avatar: committerUser.avatar_url || null,
                url: committerUser.html_url || null
              }
            : null,
          url: commit.html_url || null,
          comments: commit.commit?.comment_count || 0,
          verified: Boolean(commit.commit?.verification?.verified),
          parents: commit.parents?.length || 0,
          additions: detail?.stats?.additions ?? null,
          deletions: detail?.stats?.deletions ?? null,
          files: detail?.files?.length ?? null
        }
      })

      patchCache = items
      patchCacheTime = Date.now()
      return items
    } catch (error) {
      if (patchCache) return patchCache
      throw error
    }
  })().finally(() => {
    patchPromise = null
  })

  return patchPromise
}

ipcMain.handle('patchnotes:list', (_event, force) => getPatchNotes(Boolean(force)))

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

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  protocol.handle('app', handleAppRequest)
  protocol.handle('wallpaper', handleWallpaperRequest)
  await removeLegacyUserFile()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
