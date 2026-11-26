/**
 * The calm list of what could not be read or is not taken over, shared by
 * the import screens and the SAP check: the count in the heading, "Copy
 * list", then per file (collapsible) each place - where, why, what the app
 * did - with the line as found. Long lists start collapsed and show the
 * first lines of a file. Doc: docs/features/import-problems.md.
 */
import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Copy } from 'lucide-react'
import { problemsByFile, type ImportProblem } from '@shared/importers'
import { writeClipboardText } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { Button, toast } from '@renderer/ui'
import {
  problemConsequence,
  problemFileLabel,
  problemReason,
  problemsPlainText,
  problemWhere
} from '../logic/problemText'
import styles from './ImportProblems.module.css'

/** Up to this many problems all files start open. */
const OPEN_UP_TO = 30
/** Lines of one file shown before "Show more". */
const FIRST_LINES = 50

interface Props {
  problems: readonly ImportProblem[]
  /** The files in the order the screen shows them. */
  files?: readonly string[]
  /** Import (the rest can be taken over) or the check (the rest is compared). */
  context?: 'import' | 'check'
}

export function ImportProblems({ problems, files, context = 'import' }: Props) {
  const t = useT()
  const lang = useLanguage()
  const groups = useMemo(() => problemsByFile(problems, files), [problems, files])
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set())
  if (groups.length === 0) return null
  const startOpen = problems.length <= OPEN_UP_TO
  const isOpen = (file: string) => startOpen !== toggled.has(file)
  const toggle = (file: string) => {
    const next = new Set(toggled)
    if (next.has(file)) next.delete(file)
    else next.add(file)
    setToggled(next)
  }
  const copy = async (): Promise<void> => {
    try {
      await writeClipboardText(problemsPlainText(lang, groups))
      toast.success(t('importProblems.copied'))
    } catch {
      toast.error(t('importProblems.copyFailed'))
    }
  }

  return (
    <section className={styles.problems} aria-labelledby="import-problems-title">
      <header className={styles.head}>
        <h3 id="import-problems-title" className={styles.title}>
          {t('importProblems.title', { count: problems.length })}
        </h3>
        <Button variant="ghost" size="sm" icon={Copy} onClick={() => void copy()}>
          {t('importProblems.copy')}
        </Button>
      </header>
      <p className={styles.intro}>
        {t(context === 'check' ? 'importProblems.introCheck' : 'importProblems.introImport')}
      </p>
      {groups.map((g) => {
        const name = problemFileLabel(lang, g.file)
        const open = isOpen(g.file)
        const count = g.problems.length
        return (
          <div key={g.file} className={styles.file}>
            <Button
              variant="ghost"
              size="sm"
              icon={open ? ChevronDown : ChevronRight}
              aria-expanded={open}
              onClick={() => toggle(g.file)}
            >
              <span className={styles.fileName}>{name}</span>
              <span className={styles.fileCount}>
                {count === 1
                  ? t('importProblems.fileCountOne')
                  : t('importProblems.fileCount', { count })}
              </span>
            </Button>
            {open && <ProblemLines problems={g.problems} />}
          </div>
        )
      })}
    </section>
  )
}

function ProblemLines({ problems }: { problems: ImportProblem[] }) {
  const t = useT()
  const lang = useLanguage()
  const [all, setAll] = useState(false)
  const shown = all ? problems : problems.slice(0, FIRST_LINES)
  return (
    <>
      <ul className={styles.list}>
        {shown.map((p, i) => (
          <li key={i} className={styles.item}>
            <span className={styles.where}>{problemWhere(lang, p)}</span>
            <span className={styles.why}>
              {problemReason(lang, p)}{' '}
              <span className={styles.consequence}>{problemConsequence(lang, p)}</span>
            </span>
            {p.text && (
              <code className={styles.text} title={p.text}>
                {p.text}
              </code>
            )}
          </li>
        ))}
      </ul>
      {!all && problems.length > FIRST_LINES && (
        <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
          {t('importProblems.showMore', { count: problems.length - FIRST_LINES })}
        </Button>
      )}
    </>
  )
}
