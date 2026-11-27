import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { decodeTextBytes, parseSapStatement, sapStatementErrorMessage } from '@shared/importers'
import type { SapStatementFile } from '@shared/types'
import { askOpenPath } from './dialogs'
import type { HandlerMap } from './types'

/** A statement is a few hundred kB at most; anything far larger is not one. */
const MAX_BYTES = 20 * 1024 * 1024

/**
 * Reads and parses one statement file here and returns only the parsed
 * result. The raw text (with name and personnel number) never leaves the
 * main process and nothing is stored. Used by the dialog and by a dropped
 * file (dropHandlers.ts). Decoded like every text file (`decodeTextBytes`:
 * UTF-16 - a statement saved again in Notepad -, UTF-8, Windows-1252). Errors
 * carry a code (@shared/importers sapStatement/errors).
 */
export async function readSapStatementFile(path: string): Promise<SapStatementFile> {
  let bytes: Uint8Array
  try {
    if ((await stat(path)).size > MAX_BYTES) throw new Error('too large')
    bytes = await readFile(path)
  } catch {
    throw new Error(sapStatementErrorMessage('unreadableFile'))
  }
  return { fileName: basename(path), statement: parseSapStatement(decodeTextBytes(bytes)), path }
}

/** The SAP time statement check: open dialog, then readSapStatementFile. */
export function sapStatementHandlers(): Pick<HandlerMap, 'pickSapStatement'> {
  return {
    pickSapStatement: async () => {
      const path = await askOpenPath({
        properties: ['openFile'],
        filters: [
          { name: 'Text', extensions: ['txt'] },
          { name: '*', extensions: ['*'] }
        ]
      })
      return path ? readSapStatementFile(path) : null
    }
  }
}
