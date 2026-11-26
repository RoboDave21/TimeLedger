/**
 * One period in the compact list of many SAP bookings files: period,
 * document number(s), lines, SAP hours, projects new / known, the hours
 * worked in TimeLedger in that period (a calendar week across two months:
 * how much goes to which month, quietly under the period), and its state (ok / no worked hours
 * yet / the red "over" badge / choose a period / overlaps / already imported;
 * "already imported - is replaced" quietly under the period), and at the
 * end the trash button that takes its file(s) out of this import. A click
 * on the row (or its chevron button) shows the period's full block below it.
 */
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { SapFilePlan, SapPeriod } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, IconButton, cx } from '@renderer/ui'
import { periodState, projectCounts } from '../logic/sapBookingsMany'
import type { SapBookingsFile as FileInput } from '../state/sapBookingsUi'
import { SapBookingsFile } from './SapBookingsFile'
import { SapBookingsRemove } from './SapBookingsRemove'
import { useMonthSplitText } from './useMonthSplit'
import { OverBadge } from './SapBookingsTable'
import styles from './SapBookingsList.module.css'

/** "Week 34 2022" / "October 2024"; "No period" while none is chosen. */
export function usePeriodName(): (period: SapPeriod | null) => string {
  const t = useT()
  const fmt = useFormat()
  return (period) =>
    !period
      ? t('sapBookingsMany.noPeriod')
      : period.kind === 'month'
        ? fmt.monthYear(period.year, period.month)
        : t('sapBookingsMany.periodWeek', { week: period.week, year: period.year })
}

interface Props {
  file: SapFilePlan
  inputs: readonly FileInput[]
  expanded: boolean
  onToggle: () => void
  fileLabel: (file: string) => string
}

export function SapBookingsPeriodRow({ file, inputs, expanded, onToggle, fileLabel }: Props) {
  const t = useT()
  const periodName = usePeriodName()
  const monthSplit = useMonthSplitText()(file, false)
  const members = file.sources.map((s) => inputs[s.index])
  const lines = members.reduce((n, m) => n + m.parsed.lines.length, 0)
  const sapHc = members.reduce((n, m) => n + m.parsed.totalHc, 0)
  const worked = file.istHc.reduce((s, v) => s + v, 0)
  const { fresh, known } = projectCounts(file)
  const documents = file.sources.flatMap((s) => (s.documentNo ? [s.documentNo] : []))
  const name = periodName(file.period)
  const state = periodState(file)
  const overHc = file.overHc.reduce((s, v) => s + v, 0)
  const detailsId = `sap-period-${file.sources[0].index}`

  return (
    <>
      <tr className={cx(styles.row, expanded && styles.rowOpen)} onClick={onToggle}>
        <td className={styles.chevronCol}>
          <IconButton
            size="sm"
            icon={expanded ? ChevronDown : ChevronRight}
            label={t(expanded ? 'sapBookingsMany.collapse' : 'sapBookingsMany.expand', {
              period: name
            })}
            aria-expanded={expanded}
            aria-controls={expanded ? detailsId : undefined}
            onClick={(e) => {
              e.stopPropagation()
              onToggle()
            }}
          />
        </td>
        <td className={styles.period}>
          {name}
          {members.length > 1 && (
            <span className={styles.sub}>
              {t('sapBookingsMany.twoFiles', { count: members.length })}
            </span>
          )}
          {monthSplit && <span className={styles.sub}>{monthSplit}</span>}
          {file.earlierImports.length > 0 && !file.skipped && (
            <span className={styles.sub}>{t('sapBookingsMany.earlierReplaced')}</span>
          )}
        </td>
        <td className={styles.document}>{documents.join(', ') || '–'}</td>
        <td className={styles.num}>{lines}</td>
        <td className={styles.num}>
          <HoursValue hc={sapHc} />
        </td>
        <td className={styles.projects}>
          {fresh > 0
            ? t('sapBookingsMany.projects', { fresh, known })
            : t('sapBookingsMany.projectsKnown', { known })}
        </td>
        <td className={styles.num}>
          <HoursValue hc={worked} zeroText="–" />
        </td>
        <td className={styles.state}>
          {state === 'over' ? (
            <OverBadge hc={overHc} />
          ) : (
            <Badge
              tone={
                state === 'ok'
                  ? 'success'
                  : state === 'skipped'
                    ? 'neutral'
                    : state === 'noWorked' || state === 'nothing'
                      ? 'warning'
                      : 'danger'
              }
            >
              {t(`sapBookingsMany.state.${state}`)}
            </Badge>
          )}
        </td>
        <td className={styles.removeCol}>
          <SapBookingsRemove file={file} inputs={inputs} fileLabel={fileLabel} />
        </td>
      </tr>
      {expanded && (
        <tr className={styles.detailRow}>
          <td colSpan={9} id={detailsId}>
            <SapBookingsFile
              file={file}
              inputs={inputs}
              showMode={false}
              nested
              fileLabel={fileLabel}
            />
          </td>
        </tr>
      )}
    </>
  )
}
