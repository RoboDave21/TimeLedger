/**
 * File helpers for the browser preview: download a text file and let the user
 * pick files to read. Used only by browserApi.ts.
 */
import { decodeTextBytes } from '@shared/importers'
import type { PickedTextFile } from '@shared/ipc'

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
