import type { SapBookingsFileInput } from './types'

/**
 * Which files of one import are the same SAP document (document number at
 * the end of the file name). A copy - same number, same booking lines, e.g.
 * a renamed copy or the ".txt" and ".xls" export of one document - counts
 * once: the first file counts, the copy is shown but adds nothing. Same
 * number with other lines is a conflict: SAP has one content per document,
 * so one of the files is wrong or another document was misnamed - nothing
 * can be taken over until one of them is removed. Files without a number
 * (pasted text) are never matched. Doc: docs/features/sap-bookings-import.md
 * ("Same document twice").
 */

export interface SapDocumentIssue {
  /** Place of the later file in the input. */
  index: number
  documentNo: string
  /** The earlier file with this number (the one that counts). */
  other: string
  kind: 'copy' | 'conflict'
}

/** The booking lines of a file, order and line numbers aside (what the document says). */
function contentOf(file: SapBookingsFileInput): string {
  return file.parsed.lines
    .map((l) => [l.code, l.hc, l.unit, l.personnelNo, l.text].join('\u0001'))
    .sort()
    .join('\u0002')
}

/** Per later file with a number already seen: a copy or a conflict, in input order. */
export function documentIssues(files: readonly SapBookingsFileInput[]): SapDocumentIssue[] {
  const first = new Map<string, { file: string; content: string }>()
  const issues: SapDocumentIssue[] = []
  files.forEach((f, index) => {
    const no = f.parsed.documentNo
    if (!no) return
    const content = contentOf(f)
    const seen = first.get(no)
    if (!seen) {
      first.set(no, { file: f.parsed.file, content })
      return
    }
    const kind = seen.content === content ? 'copy' : 'conflict'
    issues.push({ index, documentNo: no, other: seen.file, kind })
  })
  return issues
}
