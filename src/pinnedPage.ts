// The page the app opens on. Saved per device, so a phone and a computer can differ.
const storageKey = 'notely:pinned-page'

export function getPinnedPage(): string | null {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

export function savePinnedPage(label: string | null) {
  try {
    if (label) localStorage.setItem(storageKey, label)
    else localStorage.removeItem(storageKey)
  } catch (reason) {
    // Storage can be blocked or full. The pin then lasts until the app closes.
    console.error(reason)
  }
}
