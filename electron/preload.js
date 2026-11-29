const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('fcraft', {
  getInfo: () => ipcRenderer.invoke('app:info'),
  win: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close')
  }
})
