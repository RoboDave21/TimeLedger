/**
 * One line of the booking table (one project, or one sub-position: "Project ·
 * Sub-position" with the full receiver, as SAP spelled it in the period -
 * another spelling than today's has a tooltip, ReceiverCell.tsx) and, when
 * expanded, the days and whole-week entries its hours come from. A click on
 * a day opens the Timesheet at that date.
 */
import { ChevronDown, ChevronRight } from 'lucide-react'
import { bookingCell, lineKeyOf } from '@shared/booking'
import { weekSegmentOf } from '@shared/calendar'
import type { BookedItem, BookingColumn, BookingLine } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { useSettings } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, cx, IconButton, Td, Tooltip, Tr } from '@renderer/ui'
import { sapHours, sourcesOf } from '../logic/lines'
import { ReceiverCell, SpellingPart } from './ReceiverCell'
import { toggleLine } from '../state/bookingUi'
import styles from './BookingTable.module.css'

export interface BookingRowProps {
  line: BookingLine
  items: readonly BookedItem[]
  columns: BookingColumn[]
  expanded: boolean
}

export function BookingRow({ line, items, columns, expanded }: BookingRowProps) {
  const t = useT()
  const booking = useSettings().booking
  const key = lineKeyOf(line)
  const toggle = (): void => toggleLine(key)
  return (
    <>
      <Tr onClick={toggle} className={styles.row}>
        <Td className={styles.expandCol}>
          <IconButton
            size="sm"
            icon={expanded ? ChevronDown : ChevronRight}
            label={t(expanded ? 'booking.table.hideDays' : 'booking.table.showDays', {
              name: line.name
            })}
            aria-expanded={expanded}
            onClick={(e) => {
              e.stopPropagation()
              toggle()
            }}
          />
        </Td>
        {columns.map((column) => {
          const value = bookingCell(line, column, booking)
          return (
            <Td
              key={column}
              numeric={column === 'hours'}
              className={cx(
                styles[column],
                column === 'receiver' && 'code',
                isLongCode(column, value) && styles.longCode
              )}
            >
              {column === 'receiver' && value === '' ? (
                <Badge tone="warning">{t('booking.table.missing')}</Badge>
              ) : column === 'receiver' ? (
                <ReceiverCell line={line} value={value} />
              ) : column === 'name' ? (
                <>
                  {line.name}
                  {line.subPositionName && (
                    <span className={styles.subName}> · {line.subPositionName}</span>
                  )}
                  <SpellingPart line={line} />
                </>
              ) : (
                value
              )}
            </Td>
          )
        })}
      </Tr>
      {expanded &&
        sourcesOf(items, line).map((item) => (
          <SourceRow key={`${item.date}|${item.scope ?? 'day'}`} item={item} columns={columns} />
        ))}
    </>
  )
}

/** Codes longer than this may wrap (normal codes stay on one line). */
const LONG_CODE = 20
const CODE_COLUMNS: ReadonlySet<BookingColumn> = new Set([
  'sendingCostCenter',
  'activityType',
  'receiver',
  'personnelNo'
])

function isLongCode(column: BookingColumn, value: string): boolean {
  return CODE_COLUMNS.has(column) && value.length > LONG_CODE
}

function SourceRow({ item, columns }: { item: BookedItem; columns: BookingColumn[] }) {
  const t = useT()
  const fmt = useFormat()
  const booking = useSettings().booking
  const hoursIndex = columns.indexOf('hours')
  const labelSpan = hoursIndex >= 0 ? hoursIndex : columns.length
  const after = hoursIndex >= 0 ? columns.length - hoursIndex - 1 : 0
  const date = fmt.dateShort(item.date)
  const label = item.scope
    ? t('booking.table.wholeWeek', { week: fmt.weekLabel(weekSegmentOf(item.date).isoWeek) })
    : date
  const open = (
    <button
      type="button"
      className={styles.sourceLink}
      aria-label={t('booking.table.openDay', { date })}
      onClick={() =>
        goTo('timesheet', {
          date: item.date,
          from: 'booking',
          ...(item.scope ? { wholeWeek: true } : {})
        })
      }
    >
      {label}
    </button>
  )
  return (
    <tr className={styles.sourceRow}>
      <td />
      <td colSpan={labelSpan} className={styles.sourceLabel}>
        {item.scope ? (
          <Tooltip content={t('booking.table.wholeWeekTip', { date })}>{open}</Tooltip>
        ) : (
          open
        )}
        {hoursIndex < 0 && <span className="num"> {sapHours(item.hc, booking)}</span>}
      </td>
      {hoursIndex >= 0 && <td className={styles.sourceHours}>{sapHours(item.hc, booking)}</td>}
      {after > 0 && <td colSpan={after} />}
    </tr>
  )
}
