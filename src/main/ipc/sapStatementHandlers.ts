import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import {
  decodeStatementBytes,
  parseSapStatement,
  sapStatementErrorMessage
} from '@shared/importers'
import { askOpenPath } from './dialogs'
import type { HandlerMap } from './types'

/** A statement is a few hundred kB at most; anything far larger is not one. */
const MAX_BYTES = 20 * 1024 * 1024

/**
 * The SAP time statement check: open dialog, read the text file, parse it
 * here and return only the parsed result. The raw text (with name and
 * personnel number) never leaves the main process and nothing is stored.
 * Errors carry a code (see @shared/importers sapStatement/errors).
 */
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
      if (!path) return null
      let bytes: Uint8Array
      try {
        if ((await stat(path)).size > MAX_BYTES) throw new Error('too large')
        bytes = await readFile(path)
      } catch {
        throw new Error(sapStatementErrorMessage('unreadableFile'))
      }
      return { fileName: basename(path), statement: parseSapStatement(decodeStatementBytes(bytes)) }
    }
  }
}
