import { app } from 'electron'
import { isAbsolute, join } from 'node:path'
import { resolveDataDir, type ResolvedDataDir } from './storage/paths'

/**
 * The Electron-dependent part of finding folders. Everything else about the
 * data folder lives in src/main/storage/paths.ts.
 */

export const isDev = !app.isPackaged

/**
 * Development-only sandbox: TIMELEDGER_SANDBOX=<absolute folder> runs the app with
 * <folder>/userData (own single-instance lock, window state, pointer file) and
 * <folder>/data as data folder, so a second instance can run next to the real one
 * without touching its data. Ignored in the packaged app.
 */
function sandboxDir(): string | null {
  const dir = process.env['TIMELEDGER_SANDBOX']
  return isDev && dir && isAbsolute(dir) ? dir : null
}

/**
 * In development, use a separate userData folder ("TimeLedger-dev"). That keeps
 * the dev pointer file, window state and single-instance lock apart from the
 * installed app, so `npm run dev` can never touch the real data folder.
 * With the sandbox switch, userData is <sandbox>/userData instead.
 * Must run before the app is ready.
 */
export function separateDevUserData(): void {
  const sandbox = sandboxDir()
  if (sandbox) app.setPath('userData', join(sandbox, 'userData'))
  else if (isDev) app.setPath('userData', join(app.getPath('appData'), 'TimeLedger-dev'))
}

export function userDataDir(): string {
  return app.getPath('userData')
}

/**
 * Data folder at startup: pointer file, else <userData>/data, in development
 * <project>/.dev-data, in the sandbox <sandbox>/data. A damaged pointer or a
 * missing configured folder comes back as `problem` (storage/paths.ts).
 */
export function resolveStartupDataDir(): Promise<ResolvedDataDir> {
  const sandbox = sandboxDir()
  return resolveDataDir({
    userDataDir: userDataDir(),
    // In development app.getAppPath() is the project root (folder of package.json).
    defaultDataDir: sandbox
      ? join(sandbox, 'data')
      : isDev
        ? join(app.getAppPath(), '.dev-data')
        : undefined
  })
}
