/**
 * A project code (SAP receiver) in the list. The column is sized for the
 * longest code (see ProjectList); when a code still does not fit it is cut
 * with "..." and the full code shows in a tooltip.
 */
import { useState } from 'react'
import { Tooltip } from '@renderer/ui'
import styles from './ProjectList.module.css'

export function CodeText({ code }: { code: string }) {
  const [cut, setCut] = useState(false)
  return (
    <Tooltip content={<span className="code">{code}</span>} disabled={!cut} describe={false}>
      <span
        className={styles.code}
        onMouseEnter={(e) => setCut(e.currentTarget.scrollWidth > e.currentTarget.clientWidth)}
      >
        {code}
      </span>
    </Tooltip>
  )
}
