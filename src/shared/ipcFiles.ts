/**
 * Files crossing between the screen and the main process (part of the
 * contract in ipc.ts, which re-exports everything here): picked text files
 * and dropped files with their own channels.
 */
import type { FileDropKind } from './importers/droppedFiles'

/**
 * A file dropped onto the window (a DOM `File`; this module has no DOM types).
 * The preload turns it into its path on disk (`webUtils.getPathForFile`) and
 * main reads it; the browser preview reads it directly.
 */
export interface DroppedFile {
  readonly name: string
  readonly size: number
  arrayBuffer(): Promise<ArrayBuffer>
}

/** A text file picked by the user, already decoded (UTF-16 / UTF-8 / Windows-1252). */
export interface PickedTextFile {
  fileName: string
  text: string
  /** Where it was read (desktop app only): keeps files of the same name from different folders apart. */
  path?: string
}

/** Renderer -> main (invoke): read dropped files by their paths (string[]). */
export const DROP_CHANNELS: Record<FileDropKind, string> = {
  sapStatement: 'timeledger:drop:sap-statement',
  sapStatements: 'timeledger:drop:sap-statements',
  textFiles: 'timeledger:drop:text-files',
  legacyExcel: 'timeledger:drop:legacy-excel'
}
