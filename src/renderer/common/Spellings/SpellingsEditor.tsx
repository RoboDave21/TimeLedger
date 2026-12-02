/**
 * "Spellings in SAP" in the project dialog (owner's decision, sketch round Y
 * A2): the time bar and one row per spelling - the spelling, from which
 * month it applies (the first one "from the beginning"; the last one is the
 * receiver above), its hours in those months, remove. "Earlier spelling"
 * adds one in front (its code typed in, the one after it then gets a month).
 * Only the months, adding and removing are edited; changes are kept in the
 * dialog until Save. State: useSpellingsEdit.ts.
 */
import { Plus, X } from 'lucide-react'
import { monthKeyOf, shiftMonthKey, spellingUsage } from '@shared/projects'
import type { Hc } from '@shared/types'
import { useToday } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, IconButton, TextInput } from '@renderer/ui'
import { MonthField } from './MonthField'
import { SpellingsBar } from './SpellingsBar'
import { spellingRangeText } from './spellingText'
import type { SpellingsEdit } from './useSpellingsEdit'
import styles from './Spellings.module.css'

export interface SpellingsEditorProps {
  edit: SpellingsEdit
  /** The receiver typed above (the last spelling). */
  code: string
  /** The project's hours per month ("YYYY-MM"). */
  months?: ReadonlyMap<string, Hc>
  /** Show the "type the spelling" error on an empty added row. */
  showErrors: boolean
}

/** The earliest month offered in the month fields. */
const EARLIEST = '2000-01'

export function SpellingsEditor({ edit, code, months, showErrors }: SpellingsEditorProps) {
  const t = useT()
  const fmt = useFormat()
  const now = monthKeyOf(useToday())
  const rows = edit.shown(code)
  const usage = spellingUsage(rows, months)
  const firstMonth = [...(months?.keys() ?? [])].sort()[0]
  // The month the spelling that is first now applies from once an earlier one is added.
  const nextFrom = rows[1]?.from
  const ownFirst = usage[0]?.firstMonth
  const firstFrom = !nextFrom
    ? now
    : ownFirst && ownFirst < nextFrom
      ? ownFirst
      : shiftMonthKey(nextFrom, -1)

  if (rows.length < 2)
    return (
      <div>
        <Button
          size="sm"
          icon={Plus}
          onClick={() => edit.addEarlier(firstFrom)}
          title={t('spellings.addEarlierTip')}
        >
          {t('spellings.addEarlier')}
        </Button>
      </div>
    )

  return (
    <div className={styles.editor}>
      <SpellingsBar list={rows} firstMonth={firstMonth} now={now} />
      <div className={styles.head} aria-hidden>
        <span>{t('spellings.colSpelling')}</span>
        <span>{t('spellings.colFrom')}</span>
        <span>{t('spellings.colHours')}</span>
      </div>
      {rows.map((r, i) => {
        const last = i === rows.length - 1
        const u = usage[i]
        const range = spellingRangeText(fmt, t, rows, i, u)
        const hours = u.hc > 0 ? ` · ${fmt.hours(u.hc, { trimZeros: true, unit: true })}` : ''
        const before = rows[i - 1]?.from
        const min = before ? shiftMonthKey(before, 1) : EARLIEST
        const max = rows[i + 1]?.from ? shiftMonthKey(rows[i + 1].from!, -1) : now
        return (
          <div key={r.key} className={styles.row} data-row="">
            {r.added ? (
              <TextInput
                className={styles.code}
                value={r.code}
                onChange={(e) => edit.setCode(i, e.target.value)}
                aria-label={t('spellings.codeLabel')}
                invalid={showErrors && r.code.trim() === ''}
                spellCheck={false}
                data-autofocus=""
              />
            ) : (
              <span className={styles.code}>{r.code}</span>
            )}
            {r.from === undefined ? (
              <span className={styles.muted}>{t('spellings.fromStart')}</span>
            ) : (
              <MonthField
                value={r.from}
                onChange={(m) => edit.setMonth(i, m)}
                min={min}
                max={max < min ? min : max}
                label={t('spellings.monthLabel', { code: r.code })}
              />
            )}
            <span className={styles.info}>
              {range}
              {hours}
            </span>
            {last ? (
              <span />
            ) : (
              <IconButton
                size="sm"
                icon={X}
                label={t('spellings.remove', { code: r.code })}
                onClick={() => edit.remove(i)}
              />
            )}
          </div>
        )
      })}
      <div>
        <Button size="sm" icon={Plus} onClick={() => edit.addEarlier(firstFrom)}>
          {t('spellings.addEarlier')}
        </Button>
      </div>
      {showErrors && edit.missingCode && (
        <p className={styles.error}>{t('spellings.codeMissing')}</p>
      )}
      <p className={styles.hint}>{t('spellings.hint')}</p>
    </div>
  )
}
