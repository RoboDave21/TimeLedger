/**
 * Settings > Sub-positions: which projects get sub-positions (receiver
 * prefix, "AF") and the user's default sub-positions every new such project
 * gets. A quiet line counts the matching projects without sub-positions and
 * offers to give them the defaults. Docs: docs/features/settings.md.
 */
import { Layers } from 'lucide-react'
import { matchesSubPositionPrefix, projectsWithoutSubPositions } from '@shared/projects'
import {
  giveDefaultSubPositions,
  setSubPositionPrefix,
  undo,
  useProjects,
  useSettings
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, CommitTextInput, Field, toast } from '@renderer/ui'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { DefaultSubPositionList } from './subPositions/DefaultSubPositionList'
import styles from './subPositions/SubPositions.module.css'

export function SubPositionsSection() {
  const t = useT()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const missing = projectsWithoutSubPositions(projects, settings).length
  // The live example uses one of the user's own project numbers when there is one.
  const sample =
    projects.find((p) => p.status === 'active' && matchesSubPositionPrefix(p.code, settings.prefix))
      ?.code ?? `${settings.prefix.trim() || 'AF'}123456`

  const prefix = settings.prefix.trim() || 'AF'
  const give = (): void => {
    const count = giveDefaultSubPositions()
    if (count > 0) {
      const text =
        count === 1
          ? t('subPositions.settings.givenOne')
          : t('subPositions.settings.givenMany', { count })
      toast.success(text, {
        action: { label: t('projects.undo'), onClick: () => void undo() }
      })
    }
  }

  return (
    <SettingsSection
      title={t('settings.sections.subPositions')}
      intro={<p>{t('subPositions.settings.intro', { prefix })}</p>}
    >
      <Field label={t('subPositions.settings.prefix')}>
        <CommitTextInput
          className={styles.prefix}
          value={settings.prefix}
          onCommit={setSubPositionPrefix}
          spellCheck={false}
        />
      </Field>
      <SettingsGroup title={t('subPositions.settings.defaultsTitle')}>
        <DefaultSubPositionList defaults={settings.defaults} sampleCode={sample.trim()} />
        <p className={styles.hint}>{t('subPositions.settings.endingHint', { prefix })}</p>
      </SettingsGroup>
      {missing > 0 && settings.defaults.length > 0 && (
        <div className={styles.missing} role="status">
          <Layers size={16} aria-hidden className={styles.missingIcon} />
          <span className={styles.missingText}>
            {missing === 1
              ? t('subPositions.settings.missingOne', { prefix })
              : t('subPositions.settings.missingMany', { count: missing, prefix })}
          </span>
          <Button size="sm" onClick={give}>
            {t('subPositions.settings.give')}
          </Button>
        </div>
      )}
    </SettingsSection>
  )
}
