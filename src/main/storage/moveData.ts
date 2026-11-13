import { copyFile, mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { hasAppData, listFiles } from './dataStore'
import { writeDataDirPointer } from './paths'

/**
 * "Move data folder": switch to a folder chosen by the user (for example a
 * synced folder). The old folder is never deleted.
 *  - Target already holds TimeLedger data -> adopt it as-is, nothing is overwritten.
 *  - Otherwise -> copy the current *.json files there (backups stay behind).
 * Finally the pointer file is updated so the next start uses the new folder.
 */

export interface MoveResult {
  dataDir: string
  /** True when existing data in the target was adopted instead of copying ours. */
  adopted: boolean
}

export async function moveDataDir(
  currentDir: string,
  targetDir: string,
  userDataDir: string
): Promise<MoveResult> {
  const target = resolve(targetDir)
  if (target === resolve(currentDir)) return { dataDir: target, adopted: false }

  const adopted = await hasAppData(target)
  if (!adopted) {
    await mkdir(target, { recursive: true })
    for (const file of await listFiles(currentDir)) {
      if (file.toLowerCase().endsWith('.json'))
        await copyFile(join(currentDir, file), join(target, file))
    }
  }
  await writeDataDirPointer(userDataDir, target)
  return { dataDir: target, adopted }
}
