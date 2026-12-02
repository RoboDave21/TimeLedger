/**
 * One booking in the history: period, when it was marked, lines and total;
 * expandable to the stored lines (a click anywhere on the row head, like the
 * booking table's rows; the chevron button is the keyboard control) with the
 * SAP document number (copy, edit, add); "Copy again" and "Take back this
 * booking". The document number also shows quietly under the period.
 */
import { ChevronDown, ChevronRight, ClipboardCopy, Undo2 } from 'lucide-react'
import { bookingLineName } from '@shared/booking'
import { targetKey } from '@shared/projects'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, Button, IconButton } from '@renderer/ui'
import { timestampParts, type HistoryEntry } from '../logic/history'
import { toggleRecord } from '../state/bookingUi'
import { useBookingCommands } from '../useBookingCommands'
import { DocumentNoLine } from './DocumentNoLine'
import styles from './BookingHistory.module.css'

export function HistoryItem({ entry, expanded }: { entry: HistoryEntry; expanded: boolean }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useBookingCommands()
  const { record, lineCount, totalHc, correction } = entry
  const stamp = timestampParts(record.createdAt)
  const period = record.periodLabel
  const linesId = `booking-lines-${record.id}`
  const toggle = (): void => toggleRecord(record.id)
  return (
    <li className={styles.item}>
      <div className={styles.summary} onClick={toggle}>
        <IconButton
          size="sm"
          className={styles.chevron}
          icon={expanded ? ChevronDown : ChevronRight}
          label={t(expanded ? 'booking.history.hideLines' : 'booking.history.showLines', {
            period
          })}
          aria-expanded={expanded}
          aria-controls={expanded ? linesId : undefined}
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
        />
        <span className={styles.period}>
          {period}
          {record.documentNo && (
            <span className={styles.periodDocument}>
              {t('booking.documentNo.short', { number: record.documentNo })}
            </span>
          )}
        </span>
        <span className={styles.badge}>
          {correction && <Badge tone="warning">{t('booking.history.correction')}</Badge>}
        </span>
        <span className={styles.marked}>
          {stamp &&
            t('booking.history.markedAt', {
              date: fmt.dayMonthYear(stamp.date),
              time: fmt.clock(stamp.time)
            })}
        </span>
        <span className={styles.count}>
          {lineCount === 1
            ? t('booking.count.linesOne')
            : t('booking.count.lines', { count: lineCount })}
        </span>
        <HoursValue className={styles.total} hc={totalHc} trimZeros unit />
        <span className={styles.actions} onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            icon={ClipboardCopy}
            disabled={lineCount === 0}
            onClick={() => void commands.copyLines(record.lines)}
          >
            {t('booking.history.copyAgain')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={Undo2}
            onClick={() => void commands.takeBack(record)}
          >
            {t('booking.history.takeBack')}
          </Button>
        </span>
      </div>
      {expanded && <DocumentNoLine record={record} />}
      {expanded && (
        <table id={linesId} className={styles.lines}>
          <tbody>
            {/* Two lines of one target are possible (a change of spelling, merged projects). */}
            {record.lines.map((line, i) => (
              <tr key={`${targetKey(line)}@${i}`}>
                <td>{bookingLineName(line)}</td>
                <td className={`${styles.muted} code`}>{line.receiver}</td>
                <td className={styles.num}>
                  <HoursValue hc={line.hc} trimZeros />
                </td>
                <td className={styles.muted}>{line.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </li>
  )
}
