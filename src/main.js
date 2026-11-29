const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron')
const path = require('node:path')

const ICON = path.join(__dirname, '..', 'public', 'logo.png')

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
  win.loadFile(path.join(__dirname, 'index.html'))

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
  // Remove the default menu bar (File / Edit / View / …).
  Menu.setApplicationMenu(null)
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
