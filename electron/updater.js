import { app, dialog } from 'electron'
import electronUpdater from 'electron-updater'

const { autoUpdater } = electronUpdater
const CHECK_INTERVAL_MS = 60 * 60 * 1000

// Updates come from GitHub Releases (see "publish" in package.json). They download in the
// background and install when the app closes, or right away if the user chooses to restart.
export function startAutoUpdates(getWindow) {
  if (!app.isPackaged) return

  // Later checks report the same downloaded update again; ask about each version only once.
  let askedAbout = ''
  autoUpdater.on('update-downloaded', async ({ version }) => {
    if (version === askedAbout) return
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
  autoUpdater.on('error', (error) => console.error('Update failed:', error.message))

  // Failures, such as being offline, are reported through the error event above.
  const check = () => autoUpdater.checkForUpdates().catch(() => {})
  void check()
  setInterval(check, CHECK_INTERVAL_MS)
}
