/**
 * The program's own small settings, apart from the user's data (never in the
 * data folder, never in a backup): `<userData>/app-settings.json`.
 * - autoCheck: look for updates at every start (on by default; off = only "Check now");
 * - lastCheck: when updates were last looked for (ms since 1970, 0 = never).
 * A missing or broken file gives the defaults; a failed write keeps the value for this run.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface AppSettings {
  autoCheck: boolean
  lastCheck: number
}

const DEFAULTS: AppSettings = { autoCheck: true, lastCheck: 0 }

export function cleanAppSettings(raw: unknown): AppSettings {
  const s = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  return {
    autoCheck: s.autoCheck !== false,
    lastCheck:
      typeof s.lastCheck === 'number' && Number.isFinite(s.lastCheck) && s.lastCheck > 0
        ? s.lastCheck
        : 0
  }
}

export interface AppSettingsFile {
  get(): AppSettings
  set(patch: Partial<AppSettings>): AppSettings
}

export function openAppSettings(userDataDir: string): AppSettingsFile {
  const file = join(userDataDir, 'app-settings.json')
  let cache: AppSettings | null = null
  const get = (): AppSettings => {
    if (cache) return cache
    try {
      cache = cleanAppSettings(JSON.parse(readFileSync(file, 'utf8')))
    } catch {
      cache = { ...DEFAULTS }
    }
    return cache
  }
  return {
    get,
    set(patch) {
      cache = cleanAppSettings({ ...get(), ...patch })
      try {
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, JSON.stringify(cache, null, 2) + '\n')
      } catch {
        // This run only.
      }
      return cache
    }
  }
}
