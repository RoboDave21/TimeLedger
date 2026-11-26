/**
 * File helpers for the browser preview: download a text file and let the user
 * pick or drop files to read. Used by browserApi.ts; `pickTextFile` also by
 * the area file import of Settings › Data (in the desktop app too).
 */
import {
  decodeStatementBytes,
  decodeTextBytes,
  parseSapStatement,
  sapStatementErrorMessage
} from '@shared/importers'
import type { DroppedFile, PickedTextFile } from '@shared/ipc'
import type { SapStatementBatch, SapStatementFile } from '@shared/types'

export function downloadText(fileName: string, content: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Opens a file picker and resolves the chosen file's text, or null when cancelled. */
export function pickTextFile(accept: string): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (!file) resolve(null)
      else void file.text().then(resolve, () => resolve(null))
    })
    input.addEventListener('cancel', () => resolve(null))
    input.click()
  })
}

/**
 * Opens a file picker for several files and resolves them decoded like the
 * desktop app does (UTF-16 / UTF-8 / Windows-1252), or null when cancelled.
 */
export function pickTextFiles(accept: string): Promise<PickedTextFile[] | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.multiple = true
    input.addEventListener('change', () => {
      const files = [...(input.files ?? [])]
      if (files.length === 0) return resolve(null)
      Promise.all(
        files.map(async (file) => ({
          fileName: file.name,
          text: decodeTextBytes(new Uint8Array(await file.arrayBuffer()))
        }))
      ).then(resolve, () => resolve(null))
    })
    input.addEventListener('cancel', () => resolve(null))
    input.click()
  })
}

/** Like the desktop app: a dropped file over 20 MB is not a list or a statement. */
const MAX_BYTES = 20 * 1024 * 1024

/** The bytes of a dropped file (the desktop app reads them in main). */
export async function droppedBytes(file: DroppedFile): Promise<Uint8Array> {
  if (file.size > MAX_BYTES) throw new Error(`Too large: ${file.name}`)
  return new Uint8Array(await file.arrayBuffer())
}

/** Dropped text files, decoded like the desktop app does. */
export function readDroppedTextFiles(files: DroppedFile[]): Promise<PickedTextFile[]> {
  return Promise.all(
    files.map(async (file) => ({
      fileName: file.name,
      text: decodeTextBytes(await droppedBytes(file))
    }))
  )
}

/** A dropped SAP time statement, decoded and parsed like main does. */
export async function readDroppedStatement(file: DroppedFile): Promise<SapStatementFile> {
  let bytes: Uint8Array
  try {
    bytes = await droppedBytes(file)
  } catch {
    throw new Error(sapStatementErrorMessage('unreadableFile'))
  }
  return { fileName: file.name, statement: parseSapStatement(decodeStatementBytes(bytes)) }
}

/** Dropped statements of old years: a file that cannot be read or holds no period is only named (as main does). */
export async function readDroppedStatements(files: DroppedFile[]): Promise<SapStatementBatch> {
  const batch: SapStatementBatch = { files: [], unreadable: [] }
  for (const file of files) {
    try {
      const read = await readDroppedStatement(file)
      if (read.statement.periods.length > 0) batch.files.push(read)
      else batch.unreadable.push(file.name)
    } catch {
      batch.unreadable.push(file.name)
    }
  }
  return batch
}
