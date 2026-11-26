import type { ImportProblem } from './types'

/** Longest line text kept in a problem (the rest is cut with "…"). */
export const PROBLEM_TEXT_MAX = 140

/** The line as found, trimmed and cut when very long (tabs shown as wide spaces). */
export function shortText(text: string, max = PROBLEM_TEXT_MAX): string {
  const one = text.replace(/\t/g, '   ').trim()
  return one.length > max ? `${one.slice(0, max - 1)}…` : one
}

export interface ProblemFile {
  file: string
  problems: ImportProblem[]
}

/**
 * Problems per file, the files in the order given (`files`, then any other
 * in order of appearance); inside a file by line, then date, as found.
 */
export function problemsByFile(
  problems: readonly ImportProblem[],
  files: readonly string[] = []
): ProblemFile[] {
  const order = [...files]
  for (const p of problems) if (!order.includes(p.file)) order.push(p.file)
  const place = (p: ImportProblem) => p.line ?? Number.MAX_SAFE_INTEGER
  return order.flatMap((file) => {
    const list = problems
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.file === file)
      .sort(
        (a, b) =>
          place(a.p) - place(b.p) || (a.p.date ?? '').localeCompare(b.p.date ?? '') || a.i - b.i
      )
      .map(({ p }) => p)
    return list.length > 0 ? [{ file, problems: list }] : []
  })
}
