/**
 * The Check screen ("Prüfen"): compares the monthly SAP time statement with
 * the ledger, day by day. It only reads what is already recorded; nothing
 * changes until a fix is clicked. The check itself lives in sap/ (its state
 * in state/importUi.ts, kept while switching screens).
 * Doc: docs/features/sap-statement-check.md.
 */
import { SapFlow } from './sap/SapFlow'
import styles from './ImportView.module.css'

export function CheckView() {
  return (
    <div className={styles.view}>
      <SapFlow />
    </div>
  )
}
