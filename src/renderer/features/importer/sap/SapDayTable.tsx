/**
 * The differing days of a period: the day (a link into the Timesheet), what
 * differs in plain words with the fitting fix below it, and the figure of
 * the row in TimeLedger and SAP with the difference (SAP - TimeLedger). A
 * fixed day stays as a quiet "Agrees now" row (with "SAP value applies, can
 * be reset in the day" when SAP's value was taken); undo makes it a
 * difference again. A credited difference names its reason below it.
 */
import type { DayCheck } from '@shared/importers'
import { HoursValue, SapMark } from '@renderer/common'
import { useDayEntry } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Badge, Button, Table, Td, Th, Tooltip, Tr, cx } from '@renderer/ui'
import type { SapRow } from '../logic/sapModel'
import { absenceKindName, sentencesOf } from '../logic/sapText'
import { useSapCommands } from '../useSapCommands'
import styles from './Sap.module.css'

function FixAction({ day }: { day: DayCheck }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapCommands()
  const fix = day.fix
  if (!fix)
    return day.noFix ? (
      <span className={styles.noFix}>{t(`sapCheck.noFix.${day.noFix}`)}</span>
    ) : null
  // Kind-only days are grouped (SapKindOnly); this button only covers a row that still has that fix.
  const { tip, label, onClick } =
    fix.kind === 'takeTimes'
      ? {
          tip: t('sapCheck.fixTip.takeTimes'),
          label: t('sapCheck.fix.takeTimes'),
          onClick: () => commands.takeTimes(day)
        }
      : fix.kind === 'takeAbsence'
        ? {
            tip: t('sapCheck.fixTip.takeAbsence', {
              kind: t(`sapCheck.kinds.${absenceKindName(fix.type)}`)
            }),
            label: t('sapCheck.fix.takeAbsence'),
            onClick: () => commands.takeAbsences([{ date: day.date, type: fix.type }])
          }
        : fix.kind === 'takeValue'
          ? {
              tip: t('sapCheck.fixTip.takeValue', { hours: fmt.hours(fix.workedHc) }),
              label: t('sapCheck.fix.takeValue'),
              onClick: () => commands.takeValue(day)
            }
          : {
              tip: t('sapCheck.kindOnly.takeTip'),
              label: t('sapCheck.kindOnly.take'),
              onClick: () => commands.takeKinds([{ date: day.date, changes: fix.changes }])
            }
  return (
    <Tooltip content={tip}>
      <Button size="sm" variant="secondary" onClick={onClick}>
        {label}
      </Button>
    </Tooltip>
  )
}

function Row({ row }: { row: SapRow }) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const commands = useSapCommands()
  const { day, fixed } = row
  const sapValue = useDayEntry(day.date)?.workedOverrideSource === 'sapStatement'
  const sentences = fixed
    ? sentencesOf(lang, row.wasDiffs, 0)
    : sentencesOf(lang, day.diffs, day.coreViolationHc)
  const { figure } = day
  const gap = figure.sapHc === null ? null : figure.sapHc - figure.appHc
  return (
    <Tr className={cx(fixed && styles.fixed)}>
      <Td className={styles.dayCol}>
        <Tooltip content={t('sapCheck.openDay', { day: fmt.dateLong(day.date) })}>
          <Button
            variant="ghost"
            size="sm"
            className={styles.dayLink}
            onClick={() => commands.openDay(day.date)}
          >
            {fmt.dateShort(day.date)}
          </Button>
        </Tooltip>
      </Td>
      <Td>
        <ul className={styles.sentences}>
          {sentences.map((s) => (
            <li key={s.text} className={cx(s.reason && styles.reason)}>
              {s.text}
            </li>
          ))}
        </ul>
        <div className={styles.rowActions}>
          {fixed ? (
            <>
              <Badge tone="success">{t('sapCheck.agreesNow')}</Badge>
              {sapValue && (
                <span className={styles.sapValue}>
                  <SapMark />
                  {t('sapDiff.check.taken')}
                </span>
              )}
            </>
          ) : (
            <FixAction day={day} />
          )}
        </div>
      </Td>
      <Td numeric className={styles.numCol}>
        <span className={styles.figure}>{t(`sapCheck.figure.${figure.kind}`)}</span>
        <HoursValue hc={figure.appHc} dimZero={false} />
      </Td>
      <Td numeric className={styles.numCol}>
        <span className={cx(styles.figure, styles.figureSpacer)} aria-hidden />
        {figure.sapHc === null ? (
          <span className={styles.none}>–</span>
        ) : (
          <HoursValue hc={figure.sapHc} dimZero={false} />
        )}
      </Td>
      <Td numeric className={styles.numCol}>
        <span className={cx(styles.figure, styles.figureSpacer)} aria-hidden />
        {gap === null ? (
          <span className={styles.none}>–</span>
        ) : (
          <HoursValue hc={gap} showPlus toneBySign={!fixed} />
        )}
      </Td>
    </Tr>
  )
}

export function SapDayTable({ rows }: { rows: SapRow[] }) {
  const t = useT()
  return (
    <Table density="compact" className={styles.table}>
      <thead>
        <tr>
          <Th className={styles.dayCol}>{t('sapCheck.columns.day')}</Th>
          <Th>{t('sapCheck.columns.what')}</Th>
          <Th numeric className={styles.numCol}>
            {t('sapCheck.columns.app')}
          </Th>
          <Th numeric className={styles.numCol}>
            {t('sapCheck.columns.sap')}
          </Th>
          <Th numeric className={styles.numCol}>
            {t('sapCheck.columns.difference')}
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <Row key={row.day.date} row={row} />
        ))}
      </tbody>
    </Table>
  )
}
