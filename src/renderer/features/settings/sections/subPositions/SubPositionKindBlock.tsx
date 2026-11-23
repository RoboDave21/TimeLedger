/**
 * One kind of project with sub-positions in Settings > Sub-positions: its
 * heading ("AF projects", from the first beginning) with remove, the receiver
 * beginnings, its default sub-positions with the live receiver example, and
 * the quiet "N of these projects have no sub-positions yet" line.
 */
import { Trash } from 'lucide-react'
import { kindForReceiver } from '@shared/projects'
import type { SubPositionKind } from '@shared/types'
import { removeSubPositionKind, undo, useProjects, useSettings } from '@renderer/data'
import { subPositionKindName, useLanguage, useT } from '@renderer/i18n'
import { IconButton, toast } from '@renderer/ui'
import { DefaultSubPositionList } from './DefaultSubPositionList'
import { GiveDefaultsLine } from './GiveDefaultsLine'
import { PrefixChips } from './PrefixChips'
import styles from './SubPositions.module.css'

export interface SubPositionKindBlockProps {
  kind: SubPositionKind
  /** The hint on beginnings is shown once, in the first block. */
  showPrefixHint: boolean
}

export function SubPositionKindBlock({ kind, showPrefixHint }: SubPositionKindBlockProps) {
  const t = useT()
  const lang = useLanguage()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const name = subPositionKindName(kind, lang)
  // The live example uses one of the user's own project numbers of this kind when there is one.
  const sample =
    projects.find((p) => p.status === 'active' && kindForReceiver(p.code, settings)?.id === kind.id)
      ?.code ?? `${kind.prefixes[0] ?? ''}123456`

  const remove = (): void => {
    if (!removeSubPositionKind(kind.id)) return
    toast.success(t('subPositions.settings.kindRemoved', { kind: name }), {
      action: { label: t('projects.undo'), onClick: () => void undo() }
    })
  }

  return (
    <section className={styles.kind} aria-label={name}>
      <div className={styles.kindHead}>
        <h3 className={styles.kindTitle}>{name}</h3>
        <IconButton
          size="sm"
          icon={Trash}
          label={t('subPositions.settings.removeKind', { kind: name })}
          onClick={remove}
        />
      </div>
      <div className={styles.kindPart}>
        <span className={styles.partLabel}>{t('subPositions.settings.prefixes')}</span>
        <PrefixChips kind={kind} kindName={name} />
        {showPrefixHint && <p className={styles.hint}>{t('subPositions.settings.prefixesHint')}</p>}
      </div>
      <div className={styles.kindPart}>
        <span className={styles.partLabel}>{t('subPositions.settings.defaultsTitle')}</span>
        <DefaultSubPositionList
          kindId={kind.id}
          defaults={kind.defaults}
          sampleCode={sample.trim()}
        />
      </div>
      <GiveDefaultsLine kind={kind} kindName={name} />
    </section>
  )
}
