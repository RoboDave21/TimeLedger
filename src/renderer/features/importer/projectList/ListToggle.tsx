/**
 * Small parts of the project list preview's summary rows: a "Show ... /
 * Hide ..." button that opens a list below it, and the "... and n more" line
 * under a long list.
 */
import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import excel from '../excel/Excel.module.css'
import styles from './ProjectList.module.css'

/** Long lists open with this many lines and "... and n more". */
export const LIST_MAX = 100

export function Toggle({
  show,
  hide,
  children
}: {
  show: string
  hide: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={excel.disclosure}>
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? hide : show}
      </Button>
      {open && children}
    </div>
  )
}

export function More({ count }: { count: number }) {
  const t = useT()
  if (count <= 0) return null
  return <p className={styles.muted}>{t('projectList.andMore', { count })}</p>
}
