/**
 * The quiet line under a receiver in the project list when SAP had another
 * spelling before ("until 03/2025 AG100123"); its tooltip lists every
 * spelling with its months and hours. Nothing for a project with one
 * spelling. Words: spellingText.ts.
 */
import { spellingsOf } from '@shared/projects'
import type { Project } from '@shared/types'
import { useProjectMonthHours } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import { earlierLine, spellingTipLines } from './spellingText'
import styles from './Spellings.module.css'

export interface SpellingLineProps {
  project: Project
}

export function SpellingLine({ project }: SpellingLineProps) {
  const t = useT()
  const fmt = useFormat()
  const months = useProjectMonthHours()
  const list = spellingsOf(project)
  const line = earlierLine(fmt, t, list)
  if (!line) return null
  const tip = (
    <>
      <b>{t('spellings.term')}</b>
      {spellingTipLines(fmt, t, list, months.get(project.id)).map((text) => (
        <div key={text} className="num">
          {text}
        </div>
      ))}
    </>
  )
  return (
    <Tooltip content={tip}>
      <span className={styles.line}>{line}</span>
    </Tooltip>
  )
}
