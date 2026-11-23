/** "AF123456.3.00.07": the project number muted, the ending stressed (how SAP gets it). */
import styles from './SubPositions.module.css'

export function ReceiverExample({ code, ending }: { code: string; ending: string }) {
  return (
    <span className={styles.example}>
      <span className={styles.exampleCode}>{code}</span>
      <span className={styles.exampleEnding}>{ending}</span>
    </span>
  )
}
