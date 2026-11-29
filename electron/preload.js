const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('fcraft', {
  getInfo: () => ipcRenderer.invoke('app:info'),
  user: {
    get: () => ipcRenderer.invoke('user:get'),
    lookup: () => ipcRenderer.invoke('user:lookup'),
    save: (username) => ipcRenderer.invoke('user:save', username),
    saveToken: (token) => ipcRenderer.invoke('user:saveToken', token),
    clear: () => ipcRenderer.invoke('user:clear')
  },
  java: {
    check: () => ipcRenderer.invoke('java:check'),
    install: () => ipcRenderer.invoke('java:install'),
    uninstall: () => ipcRenderer.invoke('java:uninstall'),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data)
      ipcRenderer.on('java:progress', listener)
      return () => ipcRenderer.removeListener('java:progress', listener)
    }
  },
  minecraft: {
    check: () => ipcRenderer.invoke('minecraft:check'),
    install: () => ipcRenderer.invoke('minecraft:install'),
    uninstall: (info) => ipcRenderer.invoke('minecraft:uninstall', info),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data)
      ipcRenderer.on('minecraft:progress', listener)
      return () => ipcRenderer.removeListener('minecraft:progress', listener)
    }
  },
  game: {
    launch: (player) => ipcRenderer.invoke('game:launch', player),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data)
      ipcRenderer.on('game:progress', listener)
      return () => ipcRenderer.removeListener('game:progress', listener)
    }
  },
  walls: {
    list: () => ipcRenderer.invoke('walls:list'),
    ensure: (url) => ipcRenderer.invoke('walls:ensure', url),
    status: (urls) => ipcRenderer.invoke('walls:status', urls),
    cacheInfo: () => ipcRenderer.invoke('walls:cacheInfo'),
    clear: () => ipcRenderer.invoke('walls:clearCache'),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data)
      ipcRenderer.on('walls:progress', listener)
      return () => ipcRenderer.removeListener('walls:progress', listener)
    }
  },
  worlds: {
    list: () => ipcRenderer.invoke('worlds:list'),
    remove: (name) => ipcRenderer.invoke('worlds:delete', name),
    onChange: (callback) => {
      const listener = () => callback()
      ipcRenderer.on('worlds:changed', listener)
      return () => ipcRenderer.removeListener('worlds:changed', listener)
    }
  },
  screenshots: {
    list: () => ipcRenderer.invoke('screenshots:list'),
    get: (name) => ipcRenderer.invoke('screenshots:get', name),
    download: (name) => ipcRenderer.invoke('screenshots:download', name),
    remove: (name) => ipcRenderer.invoke('screenshots:delete', name),
    onChange: (callback) => {
      const listener = () => callback()
      ipcRenderer.on('screenshots:changed', listener)
      return () => ipcRenderer.removeListener('screenshots:changed', listener)
    }
  },
  patchnotes: {
    list: (force) => ipcRenderer.invoke('patchnotes:list', force)
  },
  win: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close')
  }
})
