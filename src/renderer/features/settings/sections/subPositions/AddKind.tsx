/**
 * "Add another list (e.g. for EN projects)" below the lists in Settings >
 * Sub-positions: opens one small field for the first receiver beginning
 * ("EN"); Enter or leaving the field creates the list (one undo step), Escape
 * or leaving it empty closes it. A beginning that is already listed is
 * refused with the usual note.
 */
import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { cleanPrefix, kindWithPrefix } from '@shared/projects'
import { addSubPositionKind, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, CommitTextInput, IconButton } from '@renderer/ui'
import styles from './SubPositions.module.css'

export function AddKind() {
  const t = useT()
  const settings = useSettings().subPositions
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const prefix = cleanPrefix(typed)
  const owner = kindWithPrefix(settings, prefix)
  const close = (): void => {
    setOpen(false)
    setTyped('')
  }

  if (!open) {
    return (
      <div>
        <Button size="sm" icon={Plus} onClick={() => setOpen(true)}>
          {t('subPositions.settings.addKind')}
        </Button>
      </div>
    )
  }
  return (
    <div className={styles.newKind}>
      <span className={styles.partLabel}>{t('subPositions.settings.newKindLabel')}</span>
      <CommitTextInput
        size="sm"
        className={styles.prefixInput}
        value=""
        placeholder={t('subPositions.settings.newKindPlaceholder')}
        aria-label={t('subPositions.settings.newKindLabel')}
        validate={(text) => cleanPrefix(text) !== '' && !kindWithPrefix(settings, text)}
        onCommit={(text) => {
          if (text !== '') addSubPositionKind(text)
          close()
        }}
        onInput={(e) => setTyped(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
        onBlur={(e) => {
          if (e.currentTarget.value.trim() === '') close()
        }}
        refusedReason={
          owner
            ? t('errors.subPositionPrefixTaken', { prefix, kind: owner.prefixes.join(' / ') })
            : undefined
        }
        spellCheck={false}
        autoFocus
      />
      <IconButton size="sm" icon={X} label={t('common.cancel')} onClick={close} />
    </div>
  )
}
