/**
 * Check takes one statement. Several files dropped there get this after the
 * "only one file" line: the import of old years takes whole years at once,
 * and "To Import" opens it with the dropped files (when they fit there).
 */
import { FILE_DROP_RULES } from '@shared/importers'
import { dropProblem } from '@shared/util'
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { useSapImportCommands } from '../useSapImportCommands'

export function ManyStatementsHint({ files }: { files: File[] }) {
  const t = useT()
  const commands = useSapImportCommands()
  const fits =
    dropProblem(
      FILE_DROP_RULES.sapStatements,
      files.map((f) => f.name)
    ) === null

  return (
    <>
      {t('sapImport.checkMany')}{' '}
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          goTo('import', { section: 'sapStatements' })
          if (fits) void commands.pickFiles(files)
        }}
      >
        {t('sapImport.toImport')}
      </Button>
    </>
  )
}
