/**
 * Merging two projects that are one SAP project in two spellings (AG100123
 * / MAG100123): both side by side, what stays (only fields that differ;
 * preselected from the project used more recently), and the result in one
 * line ("One project: Pump station · AG100123 until 03/2025, MAG100123 since
 * 04/2025 · 598.5 h") with what happens to hours and bookings. Merge is one
 * undo step with a toast (useProjectCommands). Logic: @shared/projects
 * mergeProjects.ts; doc: docs/features/projects.md ("Merging AG / MAG pairs").
 */
import { useMemo, useState } from 'react'
import { Merge } from 'lucide-react'
import { defaultMergeChoices, planMerge, projectName } from '@shared/projects'
import type { Project } from '@shared/types'
import { getData } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Modal } from '@renderer/ui'
import { sideFacts } from '../logic/mergeFacts'
import type { ProjectCommands } from '../useProjectCommands'
import { MergeChoices } from './MergeChoices'
import { MergeSide } from './MergeSide'
import { monthText } from '@renderer/common'
import { spellingsLine } from './mergeText'
import styles from './MergeDialog.module.css'

export interface MergeDialogProps {
  /** The two projects, either order. */
  a: Project
  b: Project
  commands: ProjectCommands
  onClose: () => void
}

export function MergeDialog({ a, b, commands, onClose }: MergeDialogProps) {
  const t = useT()
  const fmt = useFormat()
  // The dialog blocks the app: the data does not change while it is open.
  const plan = useMemo(() => planMerge(getData(), a, b), [a, b])
  const [choices, setChoices] = useState(() => defaultMergeChoices(plan))
  const { older, newer, spellings } = plan
  const bookings = getData().bookings
  const olderFacts = sideFacts(older.id, plan.olderMonths, bookings)
  const newerFacts = sideFacts(newer.id, plan.newerMonths, bookings)
  const named = choices.name === older.id ? older : newer
  const name = projectName({ ...newer, name: named.name })
  const hours = (hc: number): string => fmt.hours(hc, { trimZeros: true })

  const merge = (): void => {
    if (commands.merge(a, b, choices)) onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={t('projects.merge.title')}
      description={t('projects.merge.description')}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" icon={Merge} onClick={merge} data-autofocus="">
            {t('projects.merge.confirm')}
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <div className={styles.sides}>
          <MergeSide project={older} facts={olderFacts} newer={false} />
          <MergeSide project={newer} facts={newerFacts} newer />
        </div>
        <section className={styles.section}>
          <h3 className={styles.heading}>{t('projects.merge.keepTitle')}</h3>
          <MergeChoices plan={plan} choices={choices} onChange={setChoices} />
        </section>
        <section className={styles.section}>
          <h3 className={styles.heading}>{t('projects.merge.resultTitle')}</h3>
          <p className={styles.result}>
            {t('projects.merge.result', {
              name,
              spellings: spellingsLine(fmt, t, spellings.spellings),
              hours: hours(olderFacts.hc + newerFacts.hc)
            })}
          </p>
          {spellings.overlap.length > 0 && spellings.change && (
            <p className={styles.overlap}>
              {t('projects.merge.overlap', {
                older: older.code,
                newer: newer.code,
                month: monthText(fmt, spellings.change, 'numeric'),
                hours: hours(spellings.overlapHc)
              })}
            </p>
          )}
          <p className={styles.quiet}>{t('projects.merge.moves', { older: older.code })}</p>
          <p className={styles.quiet}>{t('projects.merge.later')}</p>
        </section>
      </div>
    </Modal>
  )
}
