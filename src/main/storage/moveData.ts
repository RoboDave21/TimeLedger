import { copyFile, mkdir, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { DataFileProblem } from '@shared/saving'
import type { AppData, IsoDate } from '@shared/types'
import { isTimeLedgerFile, listFiles } from './dataFiles'
import { loadAll } from './dataStore'
import { checkTargetFolder } from './folderCheck'
import { writeDataDirPointer } from './paths'

/**
 * "Move data folder": switch to a folder chosen by the user (for example a
 * synced folder). The old folder is never deleted. Nothing about the current
 * folder changes (pointer file, the folder the app writes to) until the new
 * folder has been checked and loaded:
 *  1. check the target without changing it (folderCheck.ts): an empty folder,
 *     or a complete TimeLedger folder of a format this version reads; anything
 *     else throws and nothing happens;
 *  2. empty -> copy the current TimeLedger files there (backups stay behind);
 *     TimeLedger folder -> adopt it as it is, nothing is overwritten;
 *  3. load it; only then write the pointer file. On a failure the copied files
 *     are removed again and the app stays on the old folder.
 */

export interface MoveResult {
  dataDir: string
  /** True when existing data in the target was adopted instead of copying ours. */
  adopted: boolean
  /** The data of the new folder, as loaded. */
  data: AppData
  /** Files of a copied folder that fail the data check (our own data: loaded anyway). */
  problems: DataFileProblem[]
}

/** `currentDir` null: the current folder cannot be used (load error), nothing is copied. */
export async function moveDataDir(
  currentDir: string | null,
  targetDir: string,
  userDataDir: string,
  today: IsoDate
): Promise<MoveResult> {
  const target = resolve(targetDir)
  const problems: DataFileProblem[] = []
  const load = () => loadAll(target, today, undefined, (p) => problems.push(p))
  if (currentDir !== null && target === resolve(currentDir)) {
    return { dataDir: target, adopted: false, data: await load(), problems }
  }
  const adopted = (await checkTargetFolder(target)) === 'timeledger'
  try {
    if (!adopted) {
      await mkdir(target, { recursive: true })
      const from = currentDir
      for (const file of from === null ? [] : await listFiles(from))
        if (isTimeLedgerFile(file)) await copyFile(join(from!, file), join(target, file))
    }
    const data = await load()
    await writeDataDirPointer(userDataDir, target)
    return { dataDir: target, adopted, data, problems }
  } catch (err) {
    // The folder was empty before: whatever TimeLedger file is in it now came from us.
    if (!adopted)
      for (const file of await listFiles(target).catch(() => []))
        if (isTimeLedgerFile(file)) await unlink(join(target, file)).catch(() => undefined)
    throw err
  }
}
