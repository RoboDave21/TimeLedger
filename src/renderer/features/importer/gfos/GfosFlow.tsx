/**
 * The GFOS paste flow: a paste zone until something is pasted, then the
 * parsed days as a preview. Ctrl+V anywhere on the screen pastes (except into
 * a text field, which handles its own paste). Parsing happens immediately.
 */
import { useEffect, useMemo } from 'react'
import { gfosProblems, parseGfosPaste } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { TextArea } from '@renderer/ui'
import { setGfosText, useImportUi } from '../state/importUi'
import { GfosNothing } from './GfosNothing'
import { GfosPreview } from './GfosPreview'
import { PastedTextBar } from './PastedTextBar'
import { PasteZone } from './PasteZone'
import styles from './Gfos.module.css'

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** Ctrl+V on the screen (not inside a field) takes the clipboard text as the paste. */
function useScreenPaste(): void {
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      if (isEditable(e.target)) return
      const text = e.clipboardData?.getData('text/plain') ?? ''
      if (text.trim() === '') return
      e.preventDefault()
      setGfosText(text)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])
}

export function GfosFlow() {
  const t = useT()
  const text = useImportUi((s) => s.gfosText)
  const textFieldOpen = useImportUi((s) => s.textFieldOpen)
  const parsed = useMemo(() => parseGfosPaste(text), [text])
  const hasText = text.trim() !== ''
  useScreenPaste()

  return (
    <div className={styles.flow}>
      {hasText ? <PastedTextBar text={text} /> : <PasteZone />}
      {textFieldOpen && (
        <TextArea
          className={styles.textField}
          aria-label={t('importer.gfos.textLabel')}
          placeholder={t('importer.gfos.textPlaceholder')}
          rows={6}
          value={text}
          onChange={(e) => setGfosText(e.target.value)}
          spellCheck={false}
          data-autofocus
        />
      )}
      {hasText &&
        (parsed.days.length === 0 ? (
          <GfosNothing problems={gfosProblems(parsed)} />
        ) : (
          <GfosPreview parsed={parsed} />
        ))}
    </div>
  )
}
