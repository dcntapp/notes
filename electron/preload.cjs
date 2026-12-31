// Runs in the sandbox, which only supports CommonJS. The page gets this one function and nothing else.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('notelyDesktop', {
  // Installs a newer version if there is one, reporting the download percentage. The app restarts after 'installing'.
  update: async (onProgress) => {
    const listener = (_event, percent) => onProgress(percent)
    ipcRenderer.on('update-progress', listener)
    try {
      return await ipcRenderer.invoke('update-app')
    } finally {
      ipcRenderer.off('update-progress', listener)
    }
  },
})
