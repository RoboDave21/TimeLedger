/**
 * The unpacked screen packages on this PC: `<userData>/screen/<version>/` (the
 * built UI plus its screen.json) and `<userData>/screen/state.json` with the
 * versions that must never start again (`bad`) and the one being tried right
 * now (`trying`). Which files start: the newest package that works, else the
 * copy inside the program (always last). A start that never reported ready
 * (the app crashed or was ended while trying) counts as broken. Pure Node.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'
import {
  compareVersions,
  isVersion,
  parseManifest,
  type ProgramId,
  SCREEN_MANIFEST,
  screenCandidates,
  screenFoldersToKeep,
  type ScreenFolder,
  type ScreenManifest
} from '@shared/updates'
import { unzipTo } from './zip'

export interface ScreenCandidate {
  version: string
  dir: string
  /** The copy inside the program (the last fallback). */
  bundled: boolean
}

interface StoreState {
  bad: string[]
  trying: string
}

export interface ScreenStoreOptions {
  root: string
  /** The running program (version and fingerprint, '' = unknown). */
  program: ProgramId
  bundledDir: string
  log: (message: unknown) => void
}

export type ScreenStore = ReturnType<typeof createScreenStore>

export function createScreenStore({ root, program, bundledDir, log }: ScreenStoreOptions) {
  const stateFile = join(root, 'state.json')

  const readState = (): StoreState => {
    try {
      const s = JSON.parse(readFileSync(stateFile, 'utf8')) as Record<string, unknown>
      return {
        bad: Array.isArray(s.bad) ? s.bad.map(String) : [],
        trying: typeof s.trying === 'string' ? s.trying : ''
      }
    } catch {
      return { bad: [], trying: '' }
    }
  }
  const writeState = (s: StoreState): void => {
    try {
      mkdirSync(root, { recursive: true })
      writeFileSync(stateFile, JSON.stringify(s, null, 2) + '\n')
    } catch (err) {
      log(err)
    }
  }
  const markBad = (version: string, why: string): void => {
    const s = readState()
    if (!s.bad.includes(version)) s.bad.push(version)
    s.bad = s.bad.slice(-20)
    if (s.trying === version) s.trying = ''
    writeState(s)
    log(`screen files ${version} are not used again: ${why}`)
  }

  /** The complete unpacked packages (a folder named like its manifest's version, with index.html). */
  const folders = (): ScreenFolder[] => {
    let names: string[] = []
    try {
      names = readdirSync(root)
    } catch {
      return []
    }
    return names.filter(isVersion).flatMap((name) => {
      const dir = join(root, name)
      try {
        const m = parseManifest(JSON.parse(readFileSync(join(dir, SCREEN_MANIFEST), 'utf8')))
        return m && m.version === name && existsSync(join(dir, 'index.html'))
          ? [{ version: name, needsApp: m.needsApp, needsHash: m.needsHash }]
          : []
      } catch {
        return []
      }
    })
  }

  const bundled: ScreenCandidate = { version: program.version, dir: bundledDir, bundled: true }

  return {
    bad: (): string[] => readState().bad,

    /** The copy inside the program. */
    bundled: (): ScreenCandidate => bundled,

    /**
     * The newest package on disk that fits this program, or `base` (what a check
     * compares against; a package of another program part does not count).
     */
    newestVersion(base: string): string {
      return screenCandidates(folders(), [], program).reduce(
        (v, f) => (compareVersions(f, v) > 0 ? f : v),
        base
      )
    },

    /** The screen files to try at this start, newest first; the copy inside the program last. */
    candidates(): ScreenCandidate[] {
      const s = readState()
      if (s.trying) markBad(s.trying, 'the last start with them never reported ready')
      const list = screenCandidates(folders(), readState().bad, program).map((version) => ({
        version,
        dir: join(root, version),
        bundled: false
      }))
      return [...list, bundled]
    },

    trying(c: ScreenCandidate): void {
      if (c.bundled) return
      writeState({ ...readState(), trying: c.version })
    },

    failed(c: ScreenCandidate, why: string): void {
      if (c.bundled) log(`the screen files inside the program (${c.version}) failed: ${why}`)
      else markBad(c.version, why)
    },

    /**
     * The page reported ready: from now on this version is the one that works.
     * It and the package before it stay; older ones go (except one being downloaded).
     */
    ready(c: ScreenCandidate, downloading = ''): void {
      const s = readState()
      if (s.trying) writeState({ ...s, trying: '' })
      const keep = screenFoldersToKeep(folders(), s.bad, program, c.version)
      try {
        for (const name of readdirSync(root)) {
          if (name === 'state.json' || keep.includes(name)) continue
          if (downloading && name.startsWith(downloading)) continue
          rmSync(join(root, name), { recursive: true, force: true })
        }
      } catch {
        // No folder yet.
      }
    },

    /** Unpacks a checked package next to the others (half-written ones never count). */
    install(zip: Buffer, m: ScreenManifest): void {
      const dir = join(root, m.version)
      const part = `${dir}.partial`
      rmSync(part, { recursive: true, force: true })
      mkdirSync(root, { recursive: true })
      try {
        unzipTo(zip, part)
        writeFileSync(join(part, SCREEN_MANIFEST), JSON.stringify(m, null, 2) + '\n')
        rmSync(dir, { recursive: true, force: true })
        renameSync(part, dir)
      } catch (err) {
        rmSync(part, { recursive: true, force: true })
        throw err
      }
    }
  }
}
