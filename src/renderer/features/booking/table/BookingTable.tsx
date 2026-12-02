/**
 * The booking table: the project name, then the SAP columns "Copy for SAP"
 * fills, in SAP order and with the SAP column labels (the name is not
 * copied), one row per project (two when the period spans a change of the
 * receiver's spelling, AG / MAG), plus the total hours.
 * Every column header has a quiet button to copy just that column. Rows
 * expand to the days behind their hours.
 */
import { Copy } from 'lucide-react'
import { lineKeyOf } from '@shared/booking'
import { useBookingColumnLabels } from '@renderer/common'
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { IconButton, Table, Td, Th, Tr } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { sapHours, visibleColumns } from '../logic/lines'
import { useBookingCommands } from '../useBookingCommands'
import { useBookingUi } from '../state/bookingUi'
import { BookingRow } from './BookingRow'
import { HeadLabel } from './HeadLabel'
import styles from './BookingTable.module.css'

export function BookingTable({ model, title }: { model: BookingModel; title: string }) {
  const t = useT()
  const booking = useSettings().booking
  const commands = useBookingCommands()
  const labels = useBookingColumnLabels()
  const expanded = useBookingUi((s) => s.expandedLines)
  const { lines, items, totalHc } = model.table
  const columns = visibleColumns(booking)
  // The name always comes first, so the total's label has a cell left of the hours.
  const hoursIndex = columns.indexOf('hours')

  return (
    <Table
      aria-label={t('booking.table.label', { period: title })}
      className={styles.table}
      wrapperClassName={styles.tableWrap}
    >
      <thead>
        <tr>
          <Th className={styles.expandCol} aria-hidden />
          {columns.map((column) => (
            <Th key={column} numeric={column === 'hours'} className={styles[column]}>
              <span className={styles.head}>
                <HeadLabel text={labels[column]} />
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
            key={lineKeyOf(line)}
            line={line}
            items={items}
            columns={columns}
            expanded={expanded.includes(lineKeyOf(line))}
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
      </tbody>
    </Table>
  )
}
