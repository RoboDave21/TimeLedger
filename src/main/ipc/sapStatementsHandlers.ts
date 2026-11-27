import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { MAX_SAP_STATEMENT_FILES } from '@shared/importers'
import { fileExtension } from '@shared/util'
import type { SapStatementBatch } from '@shared/types'
import { askOpenPaths } from './dialogs'
import { readSapStatementFile } from './sapStatementHandlers'
import type { HandlerMap } from './types'

/**
 * Import of old years (Import > SAP time statements): many statement files
 * at once - picked, a whole folder, or dropped (dropHandlers.ts). Each file is
 * read and parsed here like the single statement of the Check; only the
 * parsed results cross to the screen, never the text, and nothing is logged
 * or stored. A file that cannot be read or holds no evaluation period
 * (another text file in the folder) is only named; so are the files beyond
 * the limit of one import (`tooMany`) - picked, or in the folder.
 */
export async function readSapStatementFiles(paths: readonly string[]): Promise<SapStatementBatch> {
  const batch: SapStatementBatch = { files: [], unreadable: [] }
  // One after the other: a hundred small files, no need to open them all at once.
  for (const path of paths) {
    try {
      const file = await readSapStatementFile(path)
      if (file.statement.periods.length > 0) batch.files.push(file)
      else batch.unreadable.push(file.fileName)
    } catch {
      batch.unreadable.push(basename(path))
    }
  }
  return batch
}

/** The `.txt` files directly in a folder (no subfolders), by name; beyond the limit they are only named. */
export async function readSapStatementFolder(dir: string): Promise<SapStatementBatch> {
  const entries = await readdir(dir, { withFileTypes: true })
  const names = entries
    .filter((e) => e.isFile() && fileExtension(e.name) === 'txt')
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b))
  const batch = await readSapStatementFiles(
    names.slice(0, MAX_SAP_STATEMENT_FILES).map((n) => join(dir, n))
  )
  return { ...batch, ...beyondLimit(names.slice(MAX_SAP_STATEMENT_FILES)) }
}

/** The files of one import up to the limit are read; the rest are only named. */
export async function readSapStatementsLimited(
  paths: readonly string[]
): Promise<SapStatementBatch> {
  const batch = await readSapStatementFiles(paths.slice(0, MAX_SAP_STATEMENT_FILES))
  return { ...batch, ...beyondLimit(paths.slice(MAX_SAP_STATEMENT_FILES).map((p) => basename(p))) }
}

function beyondLimit(names: string[]): Pick<SapStatementBatch, 'tooMany'> {
  return names.length > 0 ? { tooMany: names } : {}
}

export function sapStatementsHandlers(): Pick<
  HandlerMap,
  'pickSapStatements' | 'pickSapStatementFolder'
> {
  return {
    pickSapStatements: async () => {
      const paths = await askOpenPaths({
        properties: ['openFile', 'multiSelections'],
        filters: [
          { name: 'Text', extensions: ['txt'] },
          { name: '*', extensions: ['*'] }
        ]
      })
      return paths ? readSapStatementsLimited(paths) : null
    },
    pickSapStatementFolder: async () => {
      const paths = await askOpenPaths({ properties: ['openDirectory'] })
      return paths ? readSapStatementFolder(paths[0]!) : null
    }
  }
}
