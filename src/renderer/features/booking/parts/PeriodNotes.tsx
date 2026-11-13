/**
 * Quiet notes about the period: whole-week hours of a week the period cuts
 * through (where they are counted), and that a period reaching into today or
 * the future may still change.
 */
import { Info } from 'lucide-react'
import { useFormat, useT } from '@renderer/i18n'
import type { BookingModel } from '../logic/bookingModel'
import styles from './parts.module.css'

export function PeriodNotes({ model }: { model: BookingModel }) {
  const t = useT()
  const fmt = useFormat()
  const notes = model.cuts.map(({ segment, weekHc, countedHere }) => ({
    key: segment.range.from,
    text: t(countedHere ? 'booking.notes.cutCountedHere' : 'booking.notes.cutElsewhere', {
      week: fmt.weekLabel(segment.isoWeek),
      hours: fmt.hours(weekHc, { trimZeros: true }),
      date: fmt.dateShort(segment.range.from)
    })
  }))
  if (model.stillOpen) notes.push({ key: 'open', text: t('booking.notes.stillOpen') })
  if (notes.length === 0) return null
  return (
    <ul className={styles.notes}>
      {notes.map((n) => (
        <li key={n.key}>
          <Info size={14} aria-hidden className={styles.noteIcon} />
          <span>{n.text}</span>
        </li>
      ))}
    </ul>
  )
}
