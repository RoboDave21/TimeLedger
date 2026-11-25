/**
 * The line of a taken-over worked value in the day panel's result, named by
 * where it came from, with a quiet "reset" (back to the rule result,
 * undoable). A value from the SAP time statement that differs from the rules
 * carries the small "SAP" mark and, right below, the reason in one sentence:
 *
 *   [SAP] Taken from the SAP time statement          11.93 h
 *   SAP did not cut after 19:00: +0.40 h · reset
 *
 * Values from the old Excel workbook (or of unknown source) keep the plain
 * look: "Taken from the old Excel workbook  reset  5.00 h".
 */
import type { DayComputed } from '@shared/rules'
import type { SapDifferenceDay } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { HoursValue, SapMark, sapReasonWithDelta } from '@renderer/common'
import { setWorkedOverride } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import type { TakenFrom } from '../logic/dayResult'
import { ResultLine } from './ResultLine'
import styles from './DayResultSection.module.css'

export interface TakenLineProps {
  date: IsoDate
  day: DayComputed
  from: TakenFrom
  sapDiff: SapDifferenceDay | null
}

export function TakenLine({ date, day, from, sapDiff }: TakenLineProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const value = <HoursValue hc={day.workedHc} unit dimZero={false} />
  const reset = (
    <Button
      variant="ghost"
      size="sm"
      className={sapDiff ? styles.resetInline : undefined}
      onClick={() => setWorkedOverride(date, undefined)}
      aria-label={t('day.result.resetOverrideLabel', { hours: fmt.hours(day.ruleWorkedHc) })}
    >
      {t('day.result.resetOverride')}
    </Button>
  )
  if (!sapDiff)
    return (
      <ResultLine label={t(`day.result.taken.${from}`)}>
        <span className={styles.override}>
          {reset}
          {value}
        </span>
      </ResultLine>
    )
  return (
    <ResultLine
      label={
        <span className={styles.sapLabel}>
          <SapMark />
          {t('sapDiff.taken')}
        </span>
      }
      below={
        <>
          {sapReasonWithDelta(lang, sapDiff.reason, sapDiff.diffHc)}
          <span aria-hidden className={styles.dot}>
            ·
          </span>
          {reset}
        </>
      }
    >
      {value}
    </ResultLine>
  )
}
