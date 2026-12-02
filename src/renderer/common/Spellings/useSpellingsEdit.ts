/**
 * The spellings of a receiver as the project dialog edits them: rows with a
 * key (an earlier spelling added here has its code typed in), the edits of
 * @shared/projects (month, earlier spelling, remove), and the list to save -
 * the last one is always the receiver typed above, the list is stored
 * cleaned (`updateProject`).
 */
import { useState } from 'react'
import {
  spellingsOf,
  suggestedEarlierSpelling,
  withEarlierSpelling,
  withoutSpelling,
  withSpellingMonth
} from '@shared/projects'
import type { Project, ReceiverSpelling } from '@shared/types'

export interface SpellingRow extends ReceiverSpelling {
  key: string
  /** Added in this dialog: its code is typed in. */
  added?: boolean
}

export interface SpellingsEdit {
  rows: SpellingRow[]
  /** The rows as the editor shows them: the last one with the receiver typed above. */
  shown: (code: string) => SpellingRow[]
  setMonth: (index: number, month: string) => void
  setCode: (index: number, code: string) => void
  addEarlier: (month: string) => void
  remove: (index: number) => void
  /** An added row without a code (it must be typed or removed). */
  missingCode: boolean
  /** What to save with the receiver typed above (undefined: nothing changed). */
  toSave: (code: string) => ReceiverSpelling[] | undefined
}

let counter = 0
const keyed = (list: readonly ReceiverSpelling[]): SpellingRow[] =>
  list.map((s) => ({ ...s, key: `sp-${++counter}` }))

export function useSpellingsEdit(project: Project | undefined): SpellingsEdit {
  const [rows, setRows] = useState<SpellingRow[]>(() =>
    keyed(project ? spellingsOf(project) : [{ code: '' }])
  )
  const [touched, setTouched] = useState(false)
  const plain = (list: readonly SpellingRow[]): ReceiverSpelling[] =>
    list.map(({ code, from }) => (from === undefined ? { code } : { code, from }))
  const change = (next: SpellingRow[]): void => {
    setRows(next)
    setTouched(true)
  }
  return {
    rows,
    shown: (code) => rows.map((r, i) => (i === rows.length - 1 ? { ...r, code } : r)),
    setMonth: (index, month) =>
      change(rows.map((r, i) => ({ ...r, ...withSpellingMonth(plain(rows), index, month)[i] }))),
    setCode: (index, code) => change(rows.map((r, i) => (i === index ? { ...r, code } : r))),
    addEarlier: (month) => {
      const next = withEarlierSpelling(plain(rows), suggestedEarlierSpelling(plain(rows)), month)
      change([
        { ...next[0], key: `sp-${++counter}`, added: true },
        ...rows.map((r, i) => ({ ...r, ...next[i + 1] }))
      ])
    },
    remove: (index) => change(rekeyAfterRemove(rows, withoutSpelling(plain(rows), index), index)),
    missingCode: rows.some((r) => r.added && r.code.trim() === ''),
    toSave: (code) =>
      touched ? plain(rows).map((s, i) => (i === rows.length - 1 ? { ...s, code } : s)) : undefined
  }
}

/** After removing row `index`: the other rows keep their keys and flags. */
function rekeyAfterRemove(
  rows: readonly SpellingRow[],
  next: readonly ReceiverSpelling[],
  index: number
): SpellingRow[] {
  if (next.length === rows.length) return [...rows]
  const kept = rows.filter((_, i) => i !== index)
  return kept.map((r, i) => {
    const s = next[i]
    const { from: _from, ...rest } = r
    return s.from === undefined ? { ...rest, code: s.code } : { ...rest, ...s }
  })
}
