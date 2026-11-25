/**
 * What the Booking screen's buttons do: copy (table, one column, posting
 * date, a past booking), mark as booked, accept changed hours, take a
 * booking back. Each data change is one undo step and confirmed by a toast
 * with "Undo".
 */
import { createElement, type ReactNode } from 'react'
import {
  bookingColumnToText,
  bookingToTsv,
  cleanDocumentNo,
  createBookingRecord,
  createCorrectionRecord,
  dependentCorrections,
  type BookingPeriod
} from '@shared/booking'
import { formatDateDe } from '@shared/calendar'
import type { BookingColumn, BookingLine, BookingRecord } from '@shared/types'
import {
  addBookingRecord,
  batch,
  getData,
  removeBookingRecord,
  undo,
  useSettings,
  writeClipboardText
} from '@renderer/data'
import { useBookingColumnLabels } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import type { BookingModel } from './logic/bookingModel'
import { localTimestamp } from './logic/history'
import { DocumentNoField, type DocumentNoHolder } from './parts/DocumentNoField'
import { periodTitle } from './logic/periodTitle'

export interface BookingCommands {
  copyLines: (lines: BookingLine[]) => Promise<void>
  copyColumn: (lines: BookingLine[], column: BookingColumn) => Promise<void>
  copyPostingDate: (date: string) => Promise<void>
  /** `title`: the period's name in the UI language, for the dialog and toast. */
  markBooked: (model: BookingModel, title: string) => Promise<void>
  acceptCurrent: (model: BookingModel, period: BookingPeriod) => void
  takeBack: (record: BookingRecord) => Promise<void>
}

function paragraphs(texts: string[]): ReactNode {
  return createElement(
    'div',
    null,
    texts.map((text, i) => createElement('p', { key: i }, text))
  )
}

export function useBookingCommands(): BookingCommands {
  const t = useT()
  const fmt = useFormat()
  const language = useLanguage()
  const booking = useSettings().booking
  const labels = useBookingColumnLabels()
  const undoAction = { label: t('booking.actions.undo'), onClick: () => void undo() }
  const linesText = (count: number): string =>
    count === 1 ? t('booking.count.linesOne') : t('booking.count.lines', { count })

  async function copy(text: string, done: string): Promise<void> {
    try {
      await writeClipboardText(text)
      toast.success(done)
    } catch {
      // The browser's own error text is technical (and English); say it plainly.
      toast.error(t('booking.actions.copyFailed'))
    }
  }

  return {
    copyLines: (lines) =>
      copy(
        bookingToTsv(lines, booking, labels),
        lines.length === 1
          ? t('booking.actions.copiedOne')
          : t('booking.actions.copied', { count: lines.length })
      ),
    copyColumn: (lines, column) => {
      const params = { column: labels[column], count: lines.length }
      return copy(
        bookingColumnToText(lines, column, booking),
        lines.length === 1
          ? t('booking.table.columnCopiedOne', params)
          : t('booking.table.columnCopied', params)
      )
    },
    copyPostingDate: (date) => {
      const text = formatDateDe(date)
      return copy(text, t('booking.postingDate.copied', { date: text }))
    },
    markBooked: async (model, title) => {
      const preview = model.toRecord
      if (preview.lines.length === 0) return
      const texts = [
        t('booking.actions.markMessage', {
          lines: linesText(preview.lines.length),
          hours: fmt.hours(preview.totalHc, { trimZeros: true })
        })
      ]
      if (model.table.totalHc !== preview.totalHc) {
        texts.push(t('booking.actions.markOnlyUnbooked'))
      }
      // Marking stays possible, but the user should know SAP cannot take these lines.
      const noReceiver = preview.lines.filter((line) => line.receiver.trim() === '')
      if (noReceiver.length > 0) {
        const names = noReceiver.map((line) => line.name).join(', ')
        texts.push(
          noReceiver.length === 1
            ? t('booking.actions.markNoReceiverOne', { names })
            : t('booking.actions.markNoReceiver', { count: noReceiver.length, names })
        )
      }
      if (model.overAssigned.length > 0) {
        const weeks = model.overAssigned.map((w) => fmt.weekLabel(w.segment.isoWeek)).join(', ')
        texts.push(t('booking.actions.markOverWarning', { weeks }))
      }
      // The optional SAP document number, typed in the question itself.
      const documentNo: DocumentNoHolder = { value: '' }
      const ok = await confirm({
        title: t('booking.actions.markTitle', { period: title }),
        message: createElement(
          'div',
          null,
          paragraphs(texts),
          createElement(DocumentNoField, { holder: documentNo })
        ),
        confirmLabel: t('booking.actions.markBooked')
      })
      if (!ok) return
      const record = createBookingRecord(preview, localTimestamp(new Date()))
      const number = cleanDocumentNo(documentNo.value)
      addBookingRecord(number ? { ...record, documentNo: number } : record)
      toast.success(t('booking.actions.marked', { period: title }), {
        action: undoAction
      })
    },
    acceptCurrent: (model, period) => {
      const record = createCorrectionRecord(
        getData(),
        period,
        model.differences,
        localTimestamp(new Date())
      )
      if (!record) return
      batch('acceptBookingChanges', () => addBookingRecord(record))
      const title = periodTitle(period, language)
      toast.success(t('booking.attention.accepted', { period: title }), {
        action: undoAction
      })
    },
    takeBack: async (record) => {
      const dependents = dependentCorrections(getData().bookings.records, record.id)
      const texts = [t('booking.history.takeBackText')]
      if (dependents.length === 1) texts.push(t('booking.history.takeBackCorrectionsOne'))
      if (dependents.length > 1) {
        texts.push(t('booking.history.takeBackCorrections', { count: dependents.length }))
      }
      const ok = await confirm({
        title: t('booking.history.takeBackTitle', { period: record.periodLabel }),
        message: paragraphs(texts),
        confirmLabel: t('booking.history.takeBack'),
        tone: 'danger'
      })
      if (!ok) return
      batch('removeBooking', () => {
        for (const id of [record.id, ...dependents]) removeBookingRecord(id)
      })
      toast.success(t('booking.history.takenBack', { period: record.periodLabel }), {
        action: undoAction
      })
    }
  }
}
