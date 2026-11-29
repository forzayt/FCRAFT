const { app, BrowserWindow, Menu, ipcMain, net, protocol, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const DEV_URL = process.env.VITE_DEV_SERVER_URL
const RENDERER_DIR = path.join(__dirname, '..', 'dist')
const RENDERER_ENTRY = path.join(RENDERER_DIR, 'index.html')
const ICON = path.join(__dirname, '..', 'public', 'logo.png')

// Shown instead of a blank window when there is no dev server and no build yet,
// or when the dev server cannot be reached.
function infoPage({ title, message, hint }) {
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
      .card { max-width: 470px; padding: 32px; text-align: center; }
      h1 { margin: 0 0 10px; font-size: 22px; }
      p { margin: 0 0 6px; color: #9a93aa; font-size: 13px; line-height: 1.6; }
      code {
        display: inline-block;
        margin-top: 14px;
        padding: 7px 12px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.07);
        color: #c4b5fd;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${title}</h1>
      <p>${message}</p>
      <p><code>${hint}</code></p>
    </div>
  </body>
</html>`

  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

const missingBuildPage = () =>
  infoPage({
    title: 'No renderer found',
    message: 'The launcher window opened, but there is nothing to render yet.',
    hint: 'npm start'
  })

const loadFailedPage = (description) =>
  infoPage({
    title: 'Could not load the launcher',
    message: `The renderer failed to load${description ? ` (${description})` : ''}.`,
    hint: 'npm start'
  })

// Serve the production build from a privileged app:// scheme so the renderer
// can use ES modules and fetch() normally (file:// blocks both).
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true }
  }
])

function registerAppProtocol() {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url)
    const relative = pathname === '/' ? '/index.html' : pathname
    const filePath = path.normalize(path.join(RENDERER_DIR, decodeURIComponent(relative)))

    if (!filePath.startsWith(RENDERER_DIR + path.sep)) {
      return new Response('Not found', { status: 404 })
    }

    return net.fetch(pathToFileURL(filePath).toString())
  })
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
      sandbox: true
    }
  })

  win.once('ready-to-show', () => win.show())

  let fallbackShown = false

  win.webContents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (!isMainFrame || fallbackShown || code === -3) return
    fallbackShown = true
    win.show()
    win.loadURL(loadFailedPage(description))
  })

  if (DEV_URL) {
    win.loadURL(DEV_URL)
  } else if (fs.existsSync(RENDERER_ENTRY)) {
    win.loadURL('app://bundle/index.html')
  } else {
    win.loadURL(missingBuildPage())
  }

  // Open external links in the user's browser instead of inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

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

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  registerAppProtocol()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
