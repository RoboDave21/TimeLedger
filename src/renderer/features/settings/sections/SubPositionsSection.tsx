/**
 * Settings > Sub-positions: one block per list of sub-positions ("Sub-positions
 * for AF / MAF": receiver beginnings, entries, the lines about existing
 * projects), then "Add another list". Internally a list is a "kind"
 * (SubPositionKind). Docs: docs/features/settings.md.
 */
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { SettingsSection } from '../parts/SettingsSection'
import { AddKind } from './subPositions/AddKind'
import { SubPositionKindBlock } from './subPositions/SubPositionKindBlock'
import styles from './subPositions/SubPositions.module.css'

export function SubPositionsSection() {
  const t = useT()
  const { kinds } = useSettings().subPositions

  return (
    <SettingsSection
      title={t('settings.sections.subPositions')}
      intro={<p>{t('subPositions.settings.intro')}</p>}
    >
      {kinds.length === 0 && <p className={styles.hint}>{t('subPositions.settings.noKinds')}</p>}
      {kinds.map((kind, i) => (
        <SubPositionKindBlock key={kind.id} kind={kind} showPrefixHint={i === 0} />
      ))}
      <div className={styles.footer}>
        <AddKind />
        <p className={styles.hint}>{t('subPositions.settings.endingHint')}</p>
      </div>
    </SettingsSection>
  )
}
