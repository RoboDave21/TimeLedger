/**
 * The booking table: exactly the columns "Copy for SAP" copies, in SAP order
 * and with the SAP column labels, one row per project, plus the total hours.
 * Every column header has a quiet button to copy just that column. Rows
 * expand to the days behind their hours.
 */
import { Copy } from 'lucide-react'
import { targetKey } from '@shared/projects'
import { useBookingColumnLabels } from '@renderer/common'
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { cx, IconButton, Table, Td, Th, Tr } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { sapHours, visibleColumns } from '../logic/lines'
import { useBookingCommands } from '../useBookingCommands'
import { useBookingUi } from '../state/bookingUi'
import { BookingRow } from './BookingRow'
import styles from './BookingTable.module.css'

export function BookingTable({ model, title }: { model: BookingModel; title: string }) {
  const t = useT()
  const booking = useSettings().booking
  const commands = useBookingCommands()
  const labels = useBookingColumnLabels()
  const expanded = useBookingUi((s) => s.expandedLines)
  const { lines, items, totalHc } = model.table
  const columns = visibleColumns(booking)
  const hoursIndex = columns.indexOf('hours')
  // Without Name and Text nothing needs the spare width: the table keeps to its
  // columns instead of pushing them to the far edge of the card.
  const compact = !columns.includes('name') && !columns.includes('text')

  return (
    <Table
      aria-label={t('booking.table.label', { period: title })}
      className={cx(styles.table, compact && styles.compact)}
      wrapperClassName={styles.tableWrap}
    >
      <thead>
        <tr>
          <Th className={styles.expandCol} aria-hidden />
          {columns.map((column) => (
            <Th key={column} numeric={column === 'hours'} className={styles[column]}>
              <span className={styles.head}>
                {labels[column]}
                <IconButton
                  size="sm"
                  icon={Copy}
                  className={styles.copyColumn}
                  label={t('booking.table.copyColumn', { column: labels[column] })}
                  onClick={() => void commands.copyColumn(lines, column)}
                />
              </span>
            </Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <BookingRow
            key={targetKey(line)}
            line={line}
            items={items}
            columns={columns}
            expanded={expanded.includes(targetKey(line))}
          />
        ))}
        {hoursIndex > 0 && (
          <Tr total>
            <Td />
            <Td colSpan={hoursIndex}>{t('booking.table.total')}</Td>
            <Td numeric>{sapHours(totalHc, booking)}</Td>
            {columns.length > hoursIndex + 1 && <Td colSpan={columns.length - hoursIndex - 1} />}
          </Tr>
        )}
        {hoursIndex === 0 && (
          // Quantity is the first column: no column to its left for the label.
          <Tr total>
            <Td />
            <Td numeric>
              <span className={styles.totalCell}>
                <span>{t('booking.table.total')}</span>
                {sapHours(totalHc, booking)}
              </span>
            </Td>
            {columns.length > 1 && <Td colSpan={columns.length - 1} />}
          </Tr>
        )}
      </tbody>
    </Table>
  )
}
