import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { decodeTextBytes } from '@shared/importers'
import { askOpenPaths } from './dialogs'
import type { HandlerMap } from './types'

/** A project list is some 50 kB; anything far larger is not a text list. */
const MAX_BYTES = 20 * 1024 * 1024

/**
 * Open dialog for one or more text files (project lists, SAP bookings - SAP
 * saves its list export as text also under ".XLS"): read and decoded
 * here (UTF-16 with byte order mark, UTF-8, Windows-1252), returned as text.
 * Nothing is stored; the renderer previews and applies.
 */
export function textFileHandlers(): Pick<HandlerMap, 'pickTextFiles'> {
  return {
    pickTextFiles: async () => {
      const paths = await askOpenPaths({
        properties: ['openFile', 'multiSelections'],
        filters: [
          { name: 'Text', extensions: ['txt', 'xls'] },
          { name: '*', extensions: ['*'] }
        ]
      })
      if (!paths) return null
      return Promise.all(
        paths.map(async (path) => {
          if ((await stat(path)).size > MAX_BYTES) throw new Error(`Too large: ${basename(path)}`)
          return { fileName: basename(path), text: decodeTextBytes(await readFile(path)) }
        })
      )
    }
  }
}
