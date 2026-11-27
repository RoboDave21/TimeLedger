/**
 * The vacation year start SAP's figures show, when it differs from the
 * user's setting: the setting stays unless the user chooses SAP's start here
 * (and can go back). Doc: docs/features/sap-old-years-import.md ("Vacation").
 */
import type { VacationPlan } from '@shared/importers'
import { toIsoDate } from '@shared/calendar'
import type { MonthDay } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { setSapImportYearStart } from '../state/sapImportUi'

export function SapImportYearStart({ vacation }: { vacation: VacationPlan }) {
  const t = useT()
  const fmt = useFormat()
  const sap = vacation.suggestedStart
  if (!sap) return null
  const day = (md: MonthDay) => fmt.dayAndMonth(toIsoDate(2025, md.month, md.day))
  const chosen = vacation.yearStart
  if (chosen)
    return (
      <Banner
        action={
          <Button size="sm" variant="ghost" onClick={() => setSapImportYearStart(null)}>
            {t('sapImport.yearStart.keep', { own: day(chosen.old) })}
          </Button>
        }
      >
        {t('sapImport.yearStart.chosen', { sap: day(chosen.new), own: day(chosen.old) })}
      </Banner>
    )
  return (
    <Banner
      action={
        <Button size="sm" onClick={() => setSapImportYearStart(sap)}>
          {t('sapImport.yearStart.use', { sap: day(sap) })}
        </Button>
      }
    >
      {t('sapImport.yearStart.suggest', { sap: day(sap) })}
    </Banner>
  )
}
