import type { IsoDate, StatementWarning, StatementWarningCode } from '../../types'

/** Longest line text kept in a warning. */
const WARNING_TEXT_MAX = 140

/** A warning of the statement reader; the line is trimmed and cut (only day-table, totals and list lines). */
export function statementWarning(
  code: StatementWarningCode,
  lineNo: number,
  line?: string,
  date?: IsoDate,
  value?: string
): StatementWarning {
  const text = line?.trim().slice(0, WARNING_TEXT_MAX)
  return {
    code,
    lineNo,
    ...(text ? { text } : {}),
    ...(date ? { date } : {}),
    ...(value ? { value } : {})
  }
}
