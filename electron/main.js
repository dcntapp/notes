import path from 'node:path'
import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron'
import { startAutoUpdates, updateNow } from './updater.js'

const dist = path.join(import.meta.dirname, '..', 'dist-desktop')
let mainWindow = null

function openInBrowser(url) {
  if (/^https?:\/\//.test(url)) shell.openExternal(url)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 500,
    title: 'Notely',
    icon: path.join(dist, 'icon.png'),
    backgroundColor: '#fafbff',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(import.meta.dirname, 'preload.cjs'),
    },
  })
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Project links open in the default browser; the window only ever shows the app itself.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.split('#')[0] === mainWindow.webContents.getURL().split('#')[0]) return
    event.preventDefault()
    openInBrowser(url)
  })

  mainWindow.loadFile(path.join(dist, 'index.html'))
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    app.setAppUserModelId('com.dcntapp.notely')
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null)
    // "Refresh app" in the account menu
    ipcMain.handle('update-app', (event) => updateNow((percent) => {
      if (!event.sender.isDestroyed()) event.sender.send('update-progress', percent)
    }))
    createWindow()
    startAutoUpdates(() => mainWindow)
    app.on('activate', () => {
      if (!mainWindow) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
