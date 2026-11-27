/**
 * File projects on a receiver several projects here share (meetings and
 * training on one cost center) whose name matches none of them: the user
 * picks which project here it is, or a new project. Nothing is guessed; the
 * import waits until every one is chosen. Doc: docs/features/data-areas.md
 * ("Which project is which").
 */
import type { AmbiguousProject, ProjectChoices } from '@shared/dataAreas'
import { useT } from '@renderer/i18n'
import { Select } from '@renderer/ui'
import styles from './DataAreas.module.css'

/** The Select's value while nothing is chosen (matches no option: the placeholder shows). */
const UNCHOSEN = '?'

export function AreaProjectChoices({
  ambiguous,
  onChoose
}: {
  ambiguous: readonly AmbiguousProject[]
  onChoose: (choices: ProjectChoices) => void
}) {
  const t = useT()
  if (ambiguous.length === 0) return null
  return (
    <div className={styles.choices}>
      <p>{t('dataAreas.importDialog.ambiguous.intro')}</p>
      {ambiguous.map((a) => (
        <div key={a.fileId} className={styles.choice}>
          <span>
            {t('dataAreas.importDialog.ambiguous.project', { name: a.name, code: a.code })}
          </span>
          <Select
            size="sm"
            aria-label={t('dataAreas.importDialog.ambiguous.label', { name: a.name })}
            value={a.choice ?? UNCHOSEN}
            placeholder={t('dataAreas.importDialog.ambiguous.placeholder')}
            onChange={(value) => onChoose({ [a.fileId]: value })}
            options={[
              ...a.candidates.map((c) => ({ value: c.id, label: c.name || a.code })),
              {
                value: '',
                label: t('dataAreas.importDialog.ambiguous.asNew'),
                separatorBefore: true
              }
            ]}
          />
        </div>
      ))}
    </div>
  )
}
