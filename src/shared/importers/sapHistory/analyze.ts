import { defaultSettings } from '../../defaults'
import type { DayContext } from '../../rules/context'
import type { IsoDate, Settings } from '../../types'
import { flexChain, shortTimeByMonth, vacationTrack, yearCounts } from './balances'
import { collectFiles, coverage } from './collect'
import { ruleStats } from './ruleStats'
import type { HistoryFile, HistoryReport } from './types'

/**
 * The SAP history analysis: reads a folder's statement files (given as
 * text), keeps one print per month and sums up what the planning needs to
 * import the old years - coverage, TimeLedger's rules against SAP's credited
 * time, SAP's flextime chain and vacation, short-time work and labels.
 * Aggregates only. See docs/features/sap-history-analysis.md.
 */

/** The settings the rules run with: the given settings.json over the defaults (rules and targets only). */
export function historySettings(raw: unknown): Settings {
  const base = defaultSettings('2020-01-01')
  if (!raw || typeof raw !== 'object') return base
  const given = raw as Partial<Settings>
  const targets = given.targetHcByWeekday
  return {
    ...base,
    targetHcByWeekday:
      Array.isArray(targets) && targets.length === 7 ? targets : base.targetHcByWeekday,
    timeRules: { ...base.timeRules, ...(given.timeRules ?? {}) }
  }
}

/** No holidays and a "today" far ahead: only credited time is compared, which neither changes. */
const TODAY: IsoDate = '9999-12-31'

export function analyzeSapHistory(
  files: readonly HistoryFile[],
  settings: Settings
): HistoryReport {
  const { files: summaries, kept, duplicates } = collectFiles(files)
  const ctx: DayContext = { settings, holidays: new Map(), today: TODAY }
  const rules = ruleStats(kept, ctx)
  const shortTimeSince =
    kept.map((k) => k.period.shortTimeSince).find((d): d is IsoDate => d !== undefined) ?? null
  return {
    files: summaries,
    coverage: coverage(kept, duplicates),
    rulesByYear: rules.byYear,
    rulesByMonth: rules.byMonth,
    flex: flexChain(kept),
    vacation: vacationTrack(kept),
    shortTimeByMonth: shortTimeByMonth(kept),
    shortTimeSince,
    years: yearCounts(kept)
  }
}
