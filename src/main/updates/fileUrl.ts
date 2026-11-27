import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * A file: address inside `dir` (screenLoader.ts: the screen files being tried).
 * Compared as file paths, not as address text: Chromium writes some characters
 * differently than Node's pathToFileURL (a short 8.3 folder name keeps its "~",
 * Node writes "%7E"), and Windows paths ignore case.
 */
export function isFileUrlInside(url: string | undefined, dir: string): boolean {
  if (!url || !url.toLowerCase().startsWith('file:')) return false
  let path: string
  try {
    path = fileURLToPath(url)
  } catch {
    return false
  }
  const base = resolve(dir).toLowerCase()
  return path.toLowerCase().startsWith(base.endsWith(sep) ? base : base + sep)
}
