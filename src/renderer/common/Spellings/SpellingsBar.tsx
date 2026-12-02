/**
 * The thin time bar of the spellings in the project dialog: one part per
 * spelling, as long as the months it applies (from the first month with hours,
 * or a year before the first change, until now), with the months of the
 * changes under it. Purely visual: the list next to it says the same in words.
 */
import { shiftMonthKey } from '@shared/projects'
import type { ReceiverSpelling } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { SplitBar } from '@renderer/ui'
import { monthText } from './spellingText'
import styles from './Spellings.module.css'

export interface SpellingsBarProps {
  list: readonly ReceiverSpelling[]
  /** First month with hours on the project ("YYYY-MM"), if any. */
  firstMonth?: string
  /** This month ("YYYY-MM"). */
  now: string
}

const COLORS = ['var(--color-border-strong)', 'var(--color-text-subtle)']

/** Months from a to b (a <= b), both counted. */
function monthsBetween(a: string, b: string): number {
  return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1
}

export function SpellingsBar({ list, firstMonth, now }: SpellingsBarProps) {
  const t = useT()
  const fmt = useFormat()
  const changes = list.flatMap((s) => (s.from ? [s.from] : []))
  if (changes.length === 0) return null
  const fallback = shiftMonthKey(changes[0], -12)
  const start = firstMonth && firstMonth < changes[0] ? firstMonth : fallback
  const end = changes[changes.length - 1] > now ? changes[changes.length - 1] : now
  const total = monthsBetween(start, end)
  const segments = list.map((s, i) => {
    const from = s.from ?? start
    const until = list[i + 1]?.from ? shiftMonthKey(list[i + 1].from!, -1) : end
    return {
      key: `${i}-${s.code}`,
      value: Math.max(0, monthsBetween(from, until)),
      color: i === list.length - 1 ? 'var(--color-accent)' : COLORS[i % COLORS.length]
    }
  })
  const marks = [start, ...changes, end]
  return (
    <div className={styles.bar}>
      <SplitBar segments={segments} total={total} size="sm" label={t('spellings.bar')} />
      <div className={styles.barMarks} aria-hidden>
        {marks.map((m, i) => (
          <span
            key={`${i}-${m}`}
            className={styles.barMark}
            style={{ left: `${((monthsBetween(start, m) - 1) * 100) / total}%` }}
            data-edge={i === 0 ? 'start' : i === marks.length - 1 ? 'end' : undefined}
          >
            {monthText(fmt, m, 'short')}
          </span>
        ))}
      </div>
    </div>
  )
}
