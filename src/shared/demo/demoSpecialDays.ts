import type { TimeInterval } from '../types'

/** Demo days with fixed clock times (fictitious): see demoDays.ts. */

function interval(start: number, end: number, home: boolean): TimeInterval {
  return { start, end, kind: home ? 'homeoffice' : 'office' }
}

/**
 * Days that show the "Uncredited time" collection and the core-time hint:
 * work before 06:45 / after 19:00, and a long lunch that leaves 13:30-13:52
 * of the core time open. Offsets in days before today (the next Mon-Thu that
 * is still free is used).
 */
export const SPECIAL_DAYS: { offset: number; intervals: TimeInterval[] }[] = [
  {
    offset: -5,
    intervals: [interval(8 * 60 + 15, 12 * 60, false), interval(12 * 60 + 30, 19 * 60 + 25, false)]
  },
  {
    offset: -8,
    intervals: [
      interval(7 * 60 + 40, 11 * 60 + 45, false),
      interval(13 * 60 + 52, 16 * 60 + 40, false)
    ]
  },
  {
    offset: -12,
    intervals: [
      interval(6 * 60 + 20, 11 * 60 + 45, false),
      interval(12 * 60 + 15, 16 * 60 + 10, false)
    ]
  },
  {
    offset: -26,
    intervals: [
      interval(6 * 60 + 35, 11 * 60 + 30, false),
      interval(12 * 60, 16 * 60, false),
      interval(17 * 60 + 30, 19 * 60 + 40, true)
    ]
  }
]

/**
 * Days that keep a value taken from the SAP time statement where SAP
 * credited differently (the "SAP" mark, "Credited differently by SAP"):
 * SAP did not cut after 19:00 (+0.40 h), and SAP ignored a 15 min break and
 * deducted 30 min (-0.25 h). Offsets as for SPECIAL_DAYS.
 */
export const SAP_VALUE_DAYS: { offset: number; intervals: TimeInterval[]; sapHc: number }[] = [
  {
    offset: -3,
    intervals: [interval(7 * 60 + 30, 12 * 60, false), interval(12 * 60 + 30, 19 * 60 + 24, false)],
    sapHc: 1140
  },
  {
    offset: -7,
    intervals: [
      interval(7 * 60 + 30, 12 * 60 + 28, false),
      interval(12 * 60 + 43, 16 * 60 + 58, false)
    ],
    sapHc: 872
  }
]
