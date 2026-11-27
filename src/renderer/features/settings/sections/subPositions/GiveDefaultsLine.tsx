/**
 * The quiet line of a list in Settings > Sub-positions: "4 AF projects have
 * no sub-positions yet" with "Add all" - they get the whole list (one undo
 * step, a toast with Undo). Shown only when there are such projects (archived
 * ones too) and the list has entries. When some of them already have hours
 * on the project itself, "Add all" first asks where those hours go (one of
 * the list's sub-positions, or they stay on "Without sub-position"); nothing
 * moves without that choice.
 */
import { useMemo, useState } from 'react'
import { Layers } from 'lucide-react'
import { bareHoursOf, projectsWithoutSubPositions } from '@shared/projects'
import type { SubPositionKind } from '@shared/types'
import {
  giveDefaultSubPositions,
  undo,
  useAppStore,
  useBookedIndex,
  useProjects,
  useSettings
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Select, toast } from '@renderer/ui'
import styles from './SubPositions.module.css'

const KEEP = '__keep'

export function GiveDefaultsLine({ kind, prefix }: { kind: SubPositionKind; prefix: string }) {
  const t = useT()
  const fmt = useFormat()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const data = useAppStore((s) => s.data)
  const booked = useBookedIndex()
  const [asking, setAsking] = useState(false)
  const [choice, setChoice] = useState('')
  const lacking = useMemo(
    () => projectsWithoutSubPositions(projects, settings, kind.id),
    [projects, settings, kind.id]
  )
  // Hours on each such project itself (only the projects that have some).
  const bare = useMemo(
    () => lacking.map((p) => bareHoursOf(data, p.id, booked).hc).filter((hc) => hc > 0),
    [data, booked, lacking]
  )
  const missing = lacking.length
  if (missing === 0 || kind.defaults.length === 0) return null

  const give = (moveToEnding: string | null): void => {
    setAsking(false)
    const count = giveDefaultSubPositions(kind.id, moveToEnding)
    if (count === 0) return
    const text =
      count === 1
        ? t('subPositions.settings.givenOne')
        : t('subPositions.settings.givenMany', { count })
    toast.success(text, { action: { label: t('projects.undo'), onClick: () => void undo() } })
  }

  const hours = fmt.hours(bare.reduce((sum, hc) => sum + hc, 0))
  const question =
    bare.length === 1
      ? t('subPositions.bare.giveOne', { hours })
      : t('subPositions.bare.giveMany', { count: bare.length, hours })
  const options = [
    ...kind.defaults.map((d) => ({ value: d.ending, label: `${d.name} (${d.ending})` })),
    { value: KEEP, label: t('subPositions.bare.keep') }
  ]

  return (
    <>
      <div className={styles.missing} role="status">
        <Layers size={16} aria-hidden className={styles.missingIcon} />
        <span className={styles.missingText}>
          {missing === 1
            ? t('subPositions.settings.missingOne', { prefix })
            : t('subPositions.settings.missingMany', { count: missing, prefix })}
        </span>
        <Button size="sm" onClick={() => (bare.length > 0 ? setAsking(true) : give(null))}>
          {t('subPositions.settings.give')}
        </Button>
      </div>
      {asking && (
        <div className={styles.ask} role="group" aria-label={question}>
          <span className={styles.askText}>{question}</span>
          <Select
            size="sm"
            aria-label={t('subPositions.bare.giveMoveTo')}
            value={choice}
            onChange={setChoice}
            options={options}
            placeholder={t('subPositions.bare.placeholder')}
          />
          <span className={styles.askButtons}>
            <Button
              size="sm"
              variant="primary"
              disabled={choice === ''}
              onClick={() => give(choice === KEEP ? null : choice)}
            >
              {t('subPositions.settings.give')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAsking(false)}>
              {t('common.cancel')}
            </Button>
          </span>
        </div>
      )}
    </>
  )
}
