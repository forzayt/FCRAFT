const { app, BrowserWindow, Menu, ipcMain, protocol, shell } = require('electron')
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
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
