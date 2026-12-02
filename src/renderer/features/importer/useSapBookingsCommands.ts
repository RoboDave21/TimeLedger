/**
 * What the SAP bookings buttons do: choose or drop files (several at once, each for
 * its own period), add more files to the preview, read pasted text instead,
 * take everything over (one undo
 * step, confirmed by a toast with "Undo"), only learn the spellings of the
 * receivers (also one undo step), cancel. Doc:
 * docs/features/sap-bookings-import.md.
 */
import { parseSapBookings, periodRange, type SapBookingsInput } from '@shared/importers'
import {
  errorMessage,
  getData,
  importSapBookings,
  learnSapSpellings,
  openDroppedTextFiles,
  pickTextFiles,
  undo
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import type { PickedTextFile } from '@shared/ipc'
import {
  addSapBookingsFiles,
  mergeSapBookingsFiles,
  newSapBookingsFile,
  setSapBookings,
  setSapBookingsDone,
  useSapBookingsUi
} from './state/sapBookingsUi'

export interface SapBookingsCommands {
  /** The file dialog, or dropped files (drag and drop) instead. */
  pickFiles: (dropped?: File[]) => Promise<void>
  /** More files into the preview (the dialog); the read ones and the choices stay. */
  addFiles: () => Promise<void>
  readText: (text: string) => void
  apply: (input: SapBookingsInput, markBooked: boolean) => void
  /** "Only learn the spellings": no hour changes (one undo step). */
  learnSpellings: (input: SapBookingsInput) => void
  cancel: () => void
}

export function useSapBookingsCommands(): SapBookingsCommands {
  const t = useT()
  const fmt = useFormat()
  const ready = (files: PickedTextFile[]) => {
    setSapBookings({
      status: 'ready',
      files: mergeSapBookingsFiles([], files.map(readFile)),
      unknown: {},
      markBooked: true
    })
    setSapBookingsDone(null)
  }

  return {
    pickFiles: async (dropped) => {
      const before = useSapBookingsUi.getState().state
      setSapBookings({ status: 'reading' })
      try {
        const files = dropped ? await openDroppedTextFiles(dropped) : await pickTextFiles()
        if (!files) {
          setSapBookings(before.status === 'reading' ? { status: 'idle' } : before)
          return
        }
        ready(files)
      } catch (err) {
        setSapBookings({
          status: 'error',
          message: t('sapBookings.readFailed', { error: errorMessage(err) })
        })
      }
    },

    addFiles: async () => {
      try {
        const files = await pickTextFiles()
        if (files) addSapBookingsFiles(files.map(readFile))
      } catch (err) {
        toast.error(t('sapBookings.readFailed', { error: errorMessage(err) }))
      }
    },

    readText: (text) => ready([{ fileName: '', text }]),

    apply: (input, markBooked) => {
      let hc: number
      try {
        hc = importSapBookings(input, markBooked)
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      const firstDate = input.files
        .map((f) => (f.period ? periodRange(f.period).from : ''))
        .filter((d) => d !== '')
        .sort()[0]
      setSapBookings({ status: 'idle' })
      setSapBookingsDone({ hc, firstDate, weekAllocations: getData().weekAllocations })
      toast.success(t('sapBookings.applied', { hours: fmt.hours(hc) }), {
        // The note hides by itself after undo.
        action: { label: t('importer.undo'), onClick: () => void undo() }
      })
    },

    learnSpellings: (input) => {
      let count: number
      try {
        count = learnSapSpellings(input)
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      setSapBookings({ status: 'idle' })
      setSapBookingsDone(null)
      toast.success(
        count === 1 ? t('spellings.learnedNoteOne') : t('spellings.learnedNote', { count }),
        { action: { label: t('importer.undo'), onClick: () => void undo() } }
      )
    },

    cancel: () => setSapBookings({ status: 'idle' })
  }
}

/** A picked or dropped file read (by its own name, so the folder never sways the period guess). */
function readFile(f: PickedTextFile) {
  return newSapBookingsFile(parseSapBookings(f.text, f.fileName), f.path)
}
