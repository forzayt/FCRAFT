const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('fcraft', {
  getInfo: () => ipcRenderer.invoke('app:info')
})
