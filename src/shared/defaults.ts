import type {
  AdjustmentsDoc,
  AppData,
  BookingsDoc,
  Category,
  ClockRange,
  PerWeekday,
  ProjectsDoc,
  Settings
} from './types'
import { defaultSubPositionSettings } from './projects/subPositionKinds'

/**
 * Factory defaults for a fresh installation. No personal or company data here -
 * that only ever lives in the user's data folder.
 */

/** Stable ids of the built-in categories (users may rename them or add more). */
export const CATEGORY_IDS = {
  costCenter: 'cat-cost-center',
  development: 'cat-development',
  execution: 'cat-execution',
  offer: 'cat-offer',
  other: 'cat-other'
} as const

export function defaultCategories(): Category[] {
  return [
    {
      id: CATEGORY_IDS.costCenter,
      name: 'Cost center',
      color: '#64748b',
      appendProjectNameToText: true,
      sortIndex: 0
    },
    {
      id: CATEGORY_IDS.development,
      name: 'Development',
      color: '#7c3aed',
      appendProjectNameToText: false,
      sortIndex: 1
    },
    {
      id: CATEGORY_IDS.execution,
      name: 'Execution',
      color: '#0891b2',
      appendProjectNameToText: false,
      sortIndex: 2
    },
    {
      id: CATEGORY_IDS.offer,
      name: 'Offers',
      color: '#d97706',
      appendProjectNameToText: false,
      sortIndex: 3
    },
    {
      id: CATEGORY_IDS.other,
      name: 'Other',
      color: '#be185d',
      appendProjectNameToText: false,
      sortIndex: 4
    }
  ]
}

/** Mon-Thu 08:30-11:30 and 13:30-16:00, Fri 08:30-12:00, no core time on weekends. */
export function defaultCoreTime(): PerWeekday<ClockRange[]> {
  const long = (): ClockRange[] => [
    { start: 8 * 60 + 30, end: 11 * 60 + 30 },
    { start: 13 * 60 + 30, end: 16 * 60 }
  ]
  return [long(), long(), long(), long(), [{ start: 8 * 60 + 30, end: 12 * 60 }], [], []]
}

export function defaultSettings(today: string): Settings {
  const year = today.slice(0, 4)
  return {
    profile: { firstName: '', lastName: '', personnelNo: '', costCenter: '', activityType: '' },
    // Mon-Thu 8.5 h, Fri 4.5 h = 38.5 h per week
    targetHcByWeekday: [850, 850, 850, 850, 450, 0, 0],
    timeRules: {
      frameStart: 6 * 60 + 45, // 06:45
      frameEnd: 19 * 60, // 19:00
      minBreakByWeekday: [30, 30, 30, 30, 0, 0, 0],
      breakAppliesAfter: 6 * 60,
      breakWindowStart: 11 * 60 + 30, // 11:30
      breakWindowEnd: 13 * 60 + 30, // 13:30
      coreTimeByWeekday: defaultCoreTime()
    },
    flextime: { startBalanceHc: 0, startDate: `${year}-01-01`, payouts: [], payoutSkips: [] },
    vacation: {
      entitlementHcPerYear: 19250,
      carryOverHcByYear: {},
      yearStart: { month: 1, day: 1 }
    },
    companyDays: { christmasEve: true, newYearsEve: true, exceptions: [] },
    booking: {
      textTemplate: '{lastName}: {period}',
      periodLanguage: 'de',
      decimalSeparator: ',',
      copyColumns: [
        'name',
        'sendingCostCenter',
        'activityType',
        'receiver',
        'hours',
        'unit',
        'personnelNo',
        'text'
      ],
      includeHeaderRow: false
    },
    subPositions: defaultSubPositionSettings(),
    ui: { theme: 'system', language: 'system', showWeekends: false }
  }
}

export function defaultProjects(): ProjectsDoc {
  return { categories: defaultCategories(), projects: [] }
}

export function defaultAdjustments(): AdjustmentsDoc {
  return { flextime: [], vacation: [] }
}

export function defaultBookings(): BookingsDoc {
  return { records: [] }
}

/** Complete empty data set for a fresh installation. */
export function defaultAppData(today: string): AppData {
  return {
    settings: defaultSettings(today),
    projects: defaultProjects(),
    holidays: {},
    adjustments: defaultAdjustments(),
    bookings: defaultBookings(),
    weekAllocations: {},
    sapBalances: {},
    days: {}
  }
}
