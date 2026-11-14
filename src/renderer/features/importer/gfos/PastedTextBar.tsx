/** Quiet line above the preview: how much was pasted, edit the text, clear it. */
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { setTextFieldOpen, useImportUi } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'
import styles from './Gfos.module.css'

export function PastedTextBar({ text }: { text: string }) {
  const t = useT()
  const commands = useImportCommands()
  const open = useImportUi((s) => s.textFieldOpen)
  const count = text.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '').length
  return (
    <div className={styles.pastedBar}>
      <span className={styles.pastedInfo}>
        {count === 1
          ? t('importer.gfos.pastedLinesOne')
          : t('importer.gfos.pastedLines', { count })}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setTextFieldOpen(!open)}
        aria-expanded={open}
      >
        {open ? t('importer.gfos.hideText') : t('importer.gfos.editText')}
      </Button>
      <Button variant="ghost" size="sm" onClick={commands.clearPaste}>
        {t('importer.gfos.clear')}
      </Button>
    </div>
  )
}
