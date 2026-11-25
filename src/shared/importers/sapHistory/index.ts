/** Public exports of the SAP history analysis (`npm run analyze:sap`, docs/features/sap-history-analysis.md). */
export { analyzeSapHistory, historySettings } from './analyze'
export { reportText, type ReportOptions } from './reportText'
export { decodeStatementBytes } from '../sapStatement/decode'
export type { HistoryFile, HistoryReport } from './types'
