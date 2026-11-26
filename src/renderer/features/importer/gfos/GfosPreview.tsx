/**
 * Preview of the pasted GFOS days: one summary line, the new / changed days
 * (ticked by default), unchanged days only as a count (expandable), the
 * lines that could not be read (shared problem list), and one button that
 * writes the ticked days.
 */
import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { diffGfosImport, gfosProblems, type GfosParseResult } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useT, type Translate } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { gfosModel, type GfosModel } from '../logic/gfosModel'
import { useImportUi } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'
import { GfosDayTable } from './GfosDayTable'
import { ImportProblems } from '../parts/ImportProblems'
import styles from './Gfos.module.css'

function summaryText(t: Translate, c: GfosModel['counts']): string {
  const head =
    c.days === 1
      ? t('importer.gfos.summaryDaysOne')
      : t('importer.gfos.summaryDays', { count: c.days })
  const parts: string[] = []
  if (c.new > 0) parts.push(t('importer.gfos.summaryNew', { count: c.new }))
  if (c.changed > 0) parts.push(t('importer.gfos.summaryChanged', { count: c.changed }))
  if (c.same > 0) parts.push(t('importer.gfos.summarySame', { count: c.same }))
  if (c.invalid > 0) parts.push(t('importer.gfos.summaryInvalid', { count: c.invalid }))
  const line = `${head}: ${parts.join(', ')}.`
  if (c.skipped === 0) return line
  const skipped =
    c.skipped === 1
      ? t('importer.gfos.summarySkippedOne')
      : t('importer.gfos.summarySkipped', { count: c.skipped })
  return `${line} ${skipped}.`
}

export function GfosPreview({ parsed }: { parsed: GfosParseResult }) {
  const t = useT()
  const commands = useImportCommands()
  const data = useAppStore((s) => s.data)
  const deselected = useImportUi((s) => s.deselected)
  const [showSame, setShowSame] = useState(false)
  const model = useMemo(
    () => gfosModel(diffGfosImport(data, parsed), parsed.skipped.length, new Set(deselected)),
    [data, parsed, deselected]
  )
  const problems = useMemo(() => gfosProblems(parsed), [parsed])
  const selected = model.selectedDates.length
  const sameCount = model.sameRows.length

  return (
    <section className={styles.preview} aria-label={t('importer.gfos.tableLabel')}>
      <p className={styles.summary}>{summaryText(t, model.counts)}</p>
      {model.rows.length > 0 && <GfosDayTable rows={model.rows} />}
      {sameCount > 0 && (
        <div className={styles.disclosure}>
          <Button
            variant="ghost"
            size="sm"
            icon={showSame ? ChevronDown : ChevronRight}
            aria-expanded={showSame}
            onClick={() => setShowSame(!showSame)}
          >
            {showSame
              ? t('importer.gfos.hideSame')
              : sameCount === 1
                ? t('importer.gfos.showSameOne')
                : t('importer.gfos.showSame', { count: sameCount })}
          </Button>
          {showSame && <GfosDayTable rows={model.sameRows} />}
        </div>
      )}
      <ImportProblems problems={problems} />
      <div className={styles.footer}>
        <Button
          variant="primary"
          disabled={selected === 0}
          onClick={() => commands.applyGfos(parsed, model.selectedDates)}
        >
          {selected === 0
            ? t('importer.gfos.applyNone')
            : selected === 1
              ? t('importer.gfos.applyOne')
              : t('importer.gfos.apply', { count: selected })}
        </Button>
      </div>
    </section>
  )
}
