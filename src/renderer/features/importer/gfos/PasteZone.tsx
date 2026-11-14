/**
 * The large, friendly entry of the GFOS flow: what to copy in GFOS, Ctrl+V or
 * the "Paste from clipboard" button, and a text field as fallback.
 */
import { ClipboardPaste } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button, Kbd } from '@renderer/ui'
import { setTextFieldOpen, useImportUi } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'
import styles from './Gfos.module.css'

export function PasteZone() {
  const t = useT()
  const commands = useImportCommands()
  const textFieldOpen = useImportUi((s) => s.textFieldOpen)
  return (
    <section className={styles.zone} aria-labelledby="gfos-zone-title">
      <ClipboardPaste className={styles.zoneIcon} aria-hidden />
      <h2 id="gfos-zone-title" className={styles.zoneTitle}>
        {t('importer.gfos.zoneTitle')}
      </h2>
      <p className={styles.zoneText}>{t('importer.gfos.zoneSteps')}</p>
      <div className={styles.zoneActions}>
        <span className={styles.zoneKeys}>
          {t('importer.gfos.press')} <Kbd keys="Ctrl+V" />
        </span>
        <span className={styles.zoneOr}>{t('importer.gfos.or')}</span>
        <Button
          variant="primary"
          icon={ClipboardPaste}
          onClick={() => void commands.pasteFromClipboard()}
        >
          {t('importer.gfos.pasteButton')}
        </Button>
      </div>
      {!textFieldOpen && (
        <Button variant="ghost" size="sm" onClick={() => setTextFieldOpen(true)}>
          {t('importer.gfos.typeInstead')}
        </Button>
      )}
    </section>
  )
}
