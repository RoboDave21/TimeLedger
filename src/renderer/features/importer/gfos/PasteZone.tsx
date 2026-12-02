/**
 * The entry of the GFOS flow, laid out like every import entry (EntryCard):
 * what to copy in GFOS, the "Paste from clipboard" button, the text field as
 * the quiet alternative, and the hint that Ctrl+V works too (GfosFlow listens
 * for a paste anywhere on the page).
 */
import { ClipboardPaste } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button, Kbd } from '@renderer/ui'
import { EntryCard } from '../parts/EntryCard'
import entry from '../parts/EntryCard.module.css'
import { setTextFieldOpen, useImportUi } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'

export function PasteZone() {
  const t = useT()
  const commands = useImportCommands()
  const textFieldOpen = useImportUi((s) => s.textFieldOpen)
  return (
    <EntryCard icon={ClipboardPaste} titleId="gfos-zone-title" title={t('importer.gfos.zoneTitle')}>
      <p className={entry.text}>{t('importer.gfos.zoneSteps')}</p>
      <div className={entry.actions}>
        <Button
          variant="primary"
          icon={ClipboardPaste}
          onClick={() => void commands.pasteFromClipboard()}
        >
          {t('importer.gfos.pasteButton')}
        </Button>
        {!textFieldOpen && (
          <Button variant="ghost" onClick={() => setTextFieldOpen(true)}>
            {t('importer.gfos.typeInstead')}
          </Button>
        )}
      </div>
      <p className={entry.note}>
        {t('importer.gfos.orPress')} <Kbd keys="Ctrl+V" />
      </p>
    </EntryCard>
  )
}
