/**
 * The booked state of one hour cell (owner's decisions 2A / 3A, 2026-11-26):
 * no mark while the cell matches its week's label; an amber dot when it was
 * booked and its hours differ now ("Booked 5.25 h, now 4.25 h"); an empty
 * ring when it was never booked although its week has booked hours ("Not
 * booked in SAP yet"). The tooltip keeps saying what was booked (with the SAP
 * document number). The first change of a booked cell shows a short toast
 * with Undo (`isFirstBookedEdit` says when - not on every change).
 */
import type { Hc, IsoDate } from '@shared/types'
import { undo } from '@renderer/data'
import { formatFor, getLanguage, translate, type Format, type Translate } from '@renderer/i18n'
import { cx, toast } from '@renderer/ui'
import type { CellBookingMark } from '../logic/weekBooking'
import styles from './HoursCell.module.css'

/** "Booked 4 h · Document 123", "Booked 5.25 h, now 4.25 h", "Not booked in SAP yet", or null. */
export function bookedText(
  t: Translate,
  fmt: Format,
  bookedHc: Hc,
  hc: Hc,
  mark: CellBookingMark,
  docs = ''
): string | null {
  if (mark === 'open') return t('timesheet.booking.cellOpen')
  if (bookedHc === 0) return null
  const hours = (v: Hc) => fmt.hours(v, { trimZeros: true })
  const text =
    bookedHc === hc
      ? t('timesheet.cell.booked', { hours: hours(bookedHc) })
      : t('timesheet.cell.bookedChanged', { booked: hours(bookedHc), now: hours(hc) })
  return docs ? `${text} · ${t('timesheet.cell.bookedDocument', { number: docs })}` : text
}

/** The cell's mark: amber dot (changed) or empty ring (not booked yet), bottom left. */
export function CellBookingDot({ mark }: { mark: CellBookingMark }) {
  if (!mark) return null
  return (
    <span
      className={cx(
        styles.bookedMark,
        mark === 'changed' ? styles.bookedChanged : styles.bookedOpen
      )}
      aria-hidden
    />
  )
}

/** "Booked hours changed: Plant Alpha, Mon 2: 4 → 3.5 h" with Undo. `date` null = Whole week. */
export function toastBookedEdit(name: string, date: IsoDate | null, from: Hc, to: Hc): void {
  const lang = getLanguage()
  const fmt = formatFor(lang)
  const hours = (v: Hc) => fmt.hours(v, { trimZeros: true })
  const day = date ? fmt.weekdayDay(date) : translate(lang, 'timesheet.figures.wholeWeek')
  toast.info(
    translate(lang, 'timesheet.booking.edited', { name, day, from: hours(from), to: hours(to) }),
    { action: { label: translate(lang, 'timesheet.booking.undo'), onClick: () => void undo() } }
  )
}
