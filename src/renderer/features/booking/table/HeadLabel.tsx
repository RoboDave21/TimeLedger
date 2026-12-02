/**
 * A header label of the booking table that wraps cleanly in a narrow card
 * (round AA3): between words, and inside a hyphenated word only after a long
 * part - "Empfänger-" / "PSP-Element" - never after a short one, so
 * "SL-ST-Art" stays whole (logic/headLabel.ts). The break point is a zero-width
 * space, not <wbr>: Chrome breaks at <wbr> even where the header must stay on
 * one line (white-space: nowrap in a wide card).
 */
import { Fragment } from 'react'
import { wordGroups } from '../logic/headLabel'
import styles from './BookingTable.module.css'

export function HeadLabel({ text }: { text: string }) {
  return (
    <span>
      {text.split(' ').map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          {wordGroups(word).map((group, j) => (
            <Fragment key={j}>
              {j > 0 && '\u200b'}
              <span className={styles.word}>{group}</span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </span>
  )
}
