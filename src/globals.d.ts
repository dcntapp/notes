/** Version from package.json, set in vite.config.ts. The release workflow raises it for each desktop release. */
declare const __APP_VERSION__: string

interface Window {
  /** Only in the desktop app; see electron/preload.cjs. Missing on the website. */
  notelyDesktop?: { update: (onProgress: (percent: number) => void) => Promise<'installing' | 'latest' | 'failed'> }
}
