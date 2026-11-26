/**
 * The files of an import with several files: name, what it holds (a month,
 * a week), how many problems, and a quiet X that removes the file from this
 * import before anything is taken over (choose it again to bring it back).
 * Long lists start collapsed. Doc: docs/features/import-problems.md.
 */
import { useState } from 'react'
import { ChevronDown, ChevronRight, X } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button, IconButton } from '@renderer/ui'
import styles from './ImportProblems.module.css'

/** Up to this many files the list starts open. */
const OPEN_UP_TO = 8

export interface ImportFileRow {
  /** Stable key of the file in the screen's state. */
  key: string
  name: string
  /** What it holds ("Oct 2025", "Week 34 2022"), when known. */
  detail?: string
  problems: number
}

interface Props {
  files: readonly ImportFileRow[]
  onRemove: (key: string) => void
}

export function ImportFiles({ files, onRemove }: Props) {
  const t = useT()
  const [open, setOpen] = useState(files.length <= OPEN_UP_TO)
  return (
    <section
      className={styles.files}
      aria-label={t('importProblems.files.title', { count: files.length })}
    >
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {t('importProblems.files.title', { count: files.length })}
      </Button>
      {open && (
        <ul className={styles.fileList}>
          {files.map((f) => (
            <li key={f.key} className={styles.fileRow}>
              <span className={styles.fileRowName} title={f.name}>
                {f.name}
              </span>
              {f.detail && <span className={styles.fileRowDetail}>{f.detail}</span>}
              {f.problems > 0 && (
                <span className={styles.fileRowProblems}>
                  {f.problems === 1
                    ? t('importProblems.files.problemsOne')
                    : t('importProblems.files.problems', { count: f.problems })}
                </span>
              )}
              <IconButton
                size="sm"
                icon={X}
                label={t('importProblems.files.remove')}
                onClick={() => onRemove(f.key)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
