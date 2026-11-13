import { app } from 'electron'
import { join } from 'node:path'
import { resolveDataDir } from './storage/paths'

/**
 * The Electron-dependent part of finding folders. Everything else about the
 * data folder lives in src/main/storage/paths.ts.
 */

export const isDev = !app.isPackaged

/**
 * In development, use a separate userData folder ("TimeLedger-dev"). That keeps
 * the dev pointer file, window state and single-instance lock apart from the
 * installed app, so `npm run dev` can never touch the real data folder.
 * Must run before the app is ready.
 */
export function separateDevUserData(): void {
  if (isDev) app.setPath('userData', join(app.getPath('appData'), 'TimeLedger-dev'))
}

export function userDataDir(): string {
  return app.getPath('userData')
}

/** Data folder at startup: pointer file, else <userData>/data, in development <project>/.dev-data. */
export function resolveStartupDataDir(): Promise<string> {
  return resolveDataDir({
    userDataDir: userDataDir(),
    // In development app.getAppPath() is the project root (folder of package.json).
    defaultDataDir: isDev ? join(app.getAppPath(), '.dev-data') : undefined
  })
}
