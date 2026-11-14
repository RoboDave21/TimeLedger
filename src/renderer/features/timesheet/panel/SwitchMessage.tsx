/**
 * Text of the question before a worked day becomes a whole-day absence: what
 * is entered there and that a whole absence day has no working time; below,
 * quieter, the way to take only part of the day off.
 */
import styles from './SwitchMessage.module.css'

export interface SwitchMessageProps {
  /** "Times (07:12-16:15) and 4.00 h on projects are entered on this day. A whole ..." */
  text: string
  /** "Only part of the day off? Stay with 'Worked' ..." */
  help: string
}

export function SwitchMessage({ text, help }: SwitchMessageProps) {
  return (
    <div className={styles.message}>
      <p>{text}</p>
      <p className={styles.help}>{help}</p>
    </div>
  )
}
