/**
 * "Take back this booking" (history): the question, then one undo step.
 * The question says which corrections go with the record and - when other
 * bookings of the same period would still count as booked afterwards - how
 * much stays, with a ticked "Take back all n bookings for <period>".
 * Doc: docs/features/booking.md ("History").
 */
import { createElement } from 'react'
import {
  bookedInRange,
  isCorrectionRecord,
  periodTakeBackIds,
  takeBackRecords
} from '@shared/booking'
import type { BookingRecord } from '@shared/types'
import { getData, takeBackBookingRecords } from '@renderer/data'
import type { Format, Translate } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { paragraphs } from '../parts/paragraphs'
import { TakeBackAllChoice, type TakeBackAllHolder } from './TakeBackAllChoice'

interface Deps {
  t: Translate
  fmt: Format
  undoAction: { label: string; onClick: () => void }
}

export async function askTakeBack(record: BookingRecord, { t, fmt, undoAction }: Deps) {
  const records = getData().bookings.records
  const period = record.periodLabel
  // Taking back only this one; what of its period stays booked then.
  const single = takeBackRecords(records, [record.id])
  const corrections = single.removed.length - 1 + single.reduced.length
  const texts = [t('booking.history.takeBackText')]
  if (corrections === 1) texts.push(t('booking.history.takeBackCorrectionsOne'))
  if (corrections > 1) texts.push(t('booking.history.takeBackCorrections', { count: corrections }))
  const ordinary = !isCorrectionRecord(record)
  const left = bookedInRange(single.records, { from: record.from, to: record.to })
  const all = ordinary ? periodTakeBackIds(records, record) : [record.id]
  const allCount = all.filter((id) => {
    const r = records.find((x) => x.id === id)
    return r !== undefined && !isCorrectionRecord(r)
  }).length
  if (ordinary && left.hc > 0) {
    const params = { period, count: left.records, hours: fmt.hours(left.hc, { trimZeros: true }) }
    texts.push(
      left.records === 1
        ? t('booking.history.stillBookedOne', params)
        : t('booking.history.stillBooked', params)
    )
  }
  const offerAll = ordinary && left.hc > 0 && allCount > 1
  const choice: TakeBackAllHolder = { all: true }
  const ok = await confirm({
    title: t('booking.history.takeBackTitle', { period }),
    message: createElement(
      'div',
      null,
      paragraphs(texts),
      offerAll && createElement(TakeBackAllChoice, { holder: choice, count: allCount, period })
    ),
    confirmLabel: t('booking.history.takeBack'),
    tone: 'danger'
  })
  if (!ok) return
  const takeAll = offerAll && choice.all
  takeBackBookingRecords(takeAll ? all : [record.id])
  toast.success(
    takeAll
      ? t('booking.history.takenBackAll', { count: allCount, period })
      : t('booking.history.takenBack', { period }),
    { action: undoAction }
  )
}
