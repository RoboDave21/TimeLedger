/**
 * The lines of the project list to look at: skipped, not recognised, or a
 * number seen before - each with what happens. Long lists show the first
 * lines and "Show all".
 */
import { useState } from 'react'
import { useT, type Translate } from '@renderer/i18n'
import { Badge, Button, Table, Td, Th, Tr } from '@renderer/ui'
import type { ProblemRow } from '../logic/projectListModel'
import styles from './ProjectList.module.css'

const FIRST_ROWS = 100

interface Props {
  rows: ProblemRow[]
  fileLabel: (file: string) => string
  /** Several files were read: show which one a line is in. */
  showFile: boolean
}

export function ProjectListProblems({ rows, fileLabel, showFile }: Props) {
  const t = useT()
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, FIRST_ROWS)
  const count = rows.length

  return (
    <section className={styles.problems} aria-labelledby="project-list-problems">
      <h3 id="project-list-problems" className={styles.problemsTitle}>
        {count === 1
          ? t('projectList.problemsTitleOne')
          : t('projectList.problemsTitle', { count })}
      </h3>
      <Table>
        <thead>
          <tr>
            {showFile && <Th>{t('projectList.columns.file')}</Th>}
            <Th numeric>{t('projectList.columns.line')}</Th>
            <Th>{t('projectList.columns.text')}</Th>
            <Th>{t('projectList.columns.outcome')}</Th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <Tr key={row.key}>
              {showFile && (
                <Td muted className={styles.fileCell}>
                  {fileLabel(row.file)}
                </Td>
              )}
              <Td numeric muted>
                {row.line}
              </Td>
              <Td>
                <code className={styles.code}>{row.text}</code>
              </Td>
              <Td>
                <span className={styles.outcome}>
                  <Badge>{t(`projectList.outcomes.${row.outcome}`)}</Badge>
                  <span>{reasonText(t, row, fileLabel)}</span>
                </span>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
      {!all && count > FIRST_ROWS && (
        <div className={styles.showAll}>
          <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
            {t('projectList.showAllProblems', { count })}
          </Button>
        </div>
      )}
    </section>
  )
}

function reasonText(t: Translate, row: ProblemRow, fileLabel: (file: string) => string): string {
  const first = row.first
  if (!first) return t(`projectList.reasons.${row.reason}`)
  const place = first.sameFile
    ? t('projectList.placeLine', { line: first.line })
    : t('projectList.placeFileLine', { file: fileLabel(first.file), line: first.line })
  return t(`projectList.reasons.${row.reason}`, { place, name: first.name })
}
