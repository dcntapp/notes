import { app, dialog } from 'electron'
import electronUpdater from 'electron-updater'

const { autoUpdater } = electronUpdater
const CHECK_INTERVAL_MS = 60 * 60 * 1000

// True while the user is updating through "Refresh app", which installs without asking again.
let updatingNow = false
let reportProgress = () => {}

// Updates come from GitHub Releases (see "publish" in package.json). They download in the
// background and install when the app closes, or right away if the user chooses to restart.
export function startAutoUpdates(getWindow) {
  if (!app.isPackaged) return

  // Later checks report the same downloaded update again; ask about each version only once.
  let askedAbout = ''
  autoUpdater.on('update-downloaded', async ({ version }) => {
    if (updatingNow || version === askedAbout) return
    askedAbout = version
    const options = {
      type: 'info',
      title: 'Update ready',
      message: `Notely ${version} is ready to install.`,
      detail: 'Restart now, or keep working and it will be installed when you close Notely.',
      buttons: ['Restart now', 'Later'],
      defaultId: 1,
      cancelId: 1,
    }
    const window = getWindow()
    const { response } = await (window ? dialog.showMessageBox(window, options) : dialog.showMessageBox(options))
    if (response === 0) autoUpdater.quitAndInstall(true, true)
  })
  // electron-updater only reports progress if something was listening when the download began.
  autoUpdater.on('download-progress', ({ percent }) => reportProgress(Math.floor(percent)))
  autoUpdater.on('error', (error) => console.error('Update failed:', error.message))

  // Failures, such as being offline, are reported through the error event above.
  const check = () => autoUpdater.checkForUpdates().catch(() => {})
  void check()
  setInterval(check, CHECK_INTERVAL_MS)
}

// Installs the newest version straight away and restarts the app.
// Returns 'installing', 'latest' when there is nothing newer, or 'failed', for example when offline.
export async function updateNow(onProgress) {
  if (!app.isPackaged) return 'latest'
  updatingNow = true
  reportProgress = onProgress
  try {
    const result = await autoUpdater.checkForUpdates()
    if (!result?.isUpdateAvailable) return 'latest'
    await result.downloadPromise
    // Leaves time for the page to show that the app is about to restart.
    setTimeout(() => autoUpdater.quitAndInstall(true, true), 1000)
    return 'installing'
  } catch (error) {
    console.error('Update failed:', error.message)
    return 'failed'
  } finally {
    updatingNow = false
    reportProgress = () => {}
  }
}
