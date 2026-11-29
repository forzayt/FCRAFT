const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('fcraft', {
  getInfo: () => ipcRenderer.invoke('app:info'),
  user: {
    get: () => ipcRenderer.invoke('user:get'),
    save: (username) => ipcRenderer.invoke('user:save', username),
    clear: () => ipcRenderer.invoke('user:clear')
  },
  win: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close')
  }
})
