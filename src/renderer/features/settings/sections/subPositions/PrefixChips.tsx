/**
 * The receiver beginnings of one list: one small chip per beginning ("AF ×")
 * and a small field "+ Beginning" that adds one on Enter or when leaving it.
 * A beginning that is empty or already listed (in any list) is refused with
 * "Not saved. ..." saying which list has it.
 */
import { useState } from 'react'
import { X } from 'lucide-react'
import { cleanPrefix, kindWithPrefix } from '@shared/projects'
import type { SubPositionKind } from '@shared/types'
import { addSubPositionPrefix, removeSubPositionPrefix, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { CommitTextInput, IconButton } from '@renderer/ui'
import styles from './SubPositions.module.css'

export function PrefixChips({ kind, listName }: { kind: SubPositionKind; listName: string }) {
  const t = useT()
  const settings = useSettings().subPositions
  const [typed, setTyped] = useState('')
  const prefix = cleanPrefix(typed)
  const owner = kindWithPrefix(settings, prefix)
  const refused =
    prefix === ''
      ? t('errors.subPositionPrefixMissing')
      : owner
        ? t('errors.subPositionPrefixTaken', { prefix, kind: owner.prefixes.join(' / ') })
        : undefined

  return (
    <div className={styles.chips}>
      {kind.prefixes.map((p) => (
        <span key={p} className={styles.chip}>
          <span className={styles.chipText}>{p}</span>
          <IconButton
            size="sm"
            icon={X}
            label={t('subPositions.settings.removePrefix', { prefix: p })}
            onClick={() => removeSubPositionPrefix(kind.id, p)}
          />
        </span>
      ))}
      <CommitTextInput
        size="sm"
        className={styles.prefixInput}
        value=""
        placeholder={t('subPositions.settings.addPrefix')}
        aria-label={t('subPositions.settings.addPrefixTo', { list: listName })}
        validate={(text) => cleanPrefix(text) !== '' && !kindWithPrefix(settings, text)}
        onCommit={(text) => {
          if (text !== '') addSubPositionPrefix(kind.id, text)
          setTyped('')
        }}
        onInput={(e) => setTyped(e.currentTarget.value)}
        refusedReason={refused}
        spellCheck={false}
      />
    </div>
  )
}
