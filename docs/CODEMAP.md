# Code map

Where to find what. Open only the rows your change touches.
Keep this file up to date whenever files are added, moved or removed.

## Foundation

| Area                      | Files                                                         | Doc                     |
| ------------------------- | ------------------------------------------------------------- | ----------------------- |
| Data model (types)        | `src/shared/types/*.ts` (start at `index.ts`)                 | `docs/ARCHITECTURE.md`  |
| Factory defaults          | `src/shared/defaults.ts`                                      | -                       |
| Main <-> UI API contract  | `src/shared/ipc.ts`, `src/shared/ipcFiles.ts` (picked / dropped files, drop channels), `src/preload/index.ts` (incl. dropped files -> paths), `src/preload/api.d.ts` | `docs/ARCHITECTURE.md` |
| UI entry                  | `src/renderer/index.html`, `src/renderer/main.tsx` (styles, early theme and language, tab icon `app/favicon.ts`), `src/renderer/app/App.tsx` | `docs/features/app-shell.md` |
| Demo data                 | `src/shared/demo/` (see below)                                | -                       |
| App icon (SVG drawings, generated ICO/PNGs; rebuild: `npm run icons`) | `build/icon.svg`, `build/icon-16.svg`, `build/icon-20.svg`, `build/icon-24.svg`, `build/icon.ico`, `build/icon.png`, `build/icons/`; renderer `scripts/icons/build-icons.cjs` + ICO writer `scripts/icons/ico.cjs`; design drawings `docs/design/` | `docs/DESIGN.md` ("App icon") |
| Build / tooling config    | `electron.vite.config.ts`, `vite.web.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `electron-builder.yml` (incl. the publish target of releases) | `README.md` |
| Release build (tag `v*`): workflow, the program fingerprint written into the build (+ compared with the previous release for the log and notes), screen package, the release's file check; local test feed for updates | `.github/workflows/release.yml`, `scripts/release/fingerprint.mts`, `scripts/release/packScreen.mts`, `scripts/release/checkAssets.mts`, `scripts/release/testFeed.mts` (all run directly by Node) | `docs/RELEASING.md`, `docs/features/updates.md` |
| SAP history analysis command (run by Node, loads `src/shared` through Vite's module runner) | `scripts/analyze/sapHistory.mts` | `docs/features/sap-history-analysis.md` |

## Shared logic (src/shared)

Pure TypeScript, tests next to the code (`*.test.ts`). Each folder has an `index.ts`.

| Area | Files | Doc | History |
| ---- | ----- | --- | ------- |
| Units: hours, clock times (incl. `formatClockRanges` "06:20-11:45, 12:15-16:10"), ids | `util/hc.ts`, `util/clock.ts`, `util/id.ts` | `docs/CONVENTIONS.md` | - |
| Dates, ISO weeks, formatting (with a language parameter) | `calendar/dates.ts`, `calendar/dateFormat.ts` (+ test; incl. `formatDayMonthYear`, the one range rule `formatDateRange` / `joinRange`), `calendar/names.ts` (weekday / month names en + de), `calendar/isoWeek.ts` | `docs/CONVENTIONS.md` | - |
| Language setting, decimal separator, percent | `util/language.ts` (+ test) | `docs/features/languages.md` | `docs/history/languages.md` |
| Dropped files: file name ending, which drops fit a place (endings, how many - 20 by default, 400 statements for the import of old years `MAX_SAP_STATEMENT_FILES`, 400 text lists for SAP bookings of old years `MAX_TEXT_FILES`), "the drag carries files"; the places of Import / Check and their endings | `util/fileDrop.ts` (+ test), `importers/droppedFiles.ts` (`FILE_DROP_RULES`) | `docs/features/sap-statement-check.md` ("Drag and drop") | `docs/history/import.md` |
| Week segments of a calendar month (`weekSegmentsOfMonth`, `weekSegmentOf`, the other part of a split week `otherSegmentOf`, segment start) | `calendar/monthSegments.ts` | `docs/features/timesheet.md` | `docs/history/timesheet.md` |
| Holidays (Austria; stable `key`, `builtInHolidayKey`) | `calendar/holidaysAT.ts`, `calendar/holidayLookup.ts` | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Day rules (credited hours; Worked / Target / Absence / Overtime; cut pieces, uncredited minutes; vacation / sick intervals; kinds of work incl. business trip / passive travel / training `isWorkKind`; whole days of training and short-time work) | `rules/context.ts`, `rules/intervals.ts`, `rules/dayComputation.ts`, `rules/absenceFigures.ts`, `rules/range.ts`, `rules/clockRanges.ts` (spans of a day); tests `rules/absenceIntervals.test.ts` (vacation / sick as clock time), `rules/newKinds.test.ts` (business trip, passive travel, training, short-time work) | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Whole-day absence for several days: which days are set, skipped, replaced (`planAbsenceRange`, `hasWorkEntries`; a whole day of training skips only days with clock times) | `rules/absenceRange.ts` (+ test) | `docs/features/timesheet.md` | `docs/history/timesheet.md` |
| Core time not covered (information only) | `rules/coreTime.ts` (+ `coreTime.test.ts`, which also covers `clockRanges.ts` and the cut pieces) | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Flextime / vacation balances, monthly flextime payout and months without payout (`monthPayout`, `payoutSkips`), vacation year (start day, range, which year a date belongs to) | `rules/flextime.ts`, `rules/flextimePayout.ts` (+ test), `rules/vacation.ts`, `rules/vacationYear.ts` (+ test) | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Projects as booking targets: sub-positions (`targetKey` "prj/sub", full receiver, `targetName`); kinds of projects with sub-positions (receiver beginnings, longest wins `kindForReceiver`, defaults for new projects, projects without sub-positions per kind, load-time conversion of the 0.3.0 settings `normalizeSubPositionSettings`); the format 1 -> 2 conversion of AF receivers with an ending (`convertSubPositionCodes`, `migrateDataToSubPositions`) | `projects/targets.ts`, `projects/subPositionKinds.ts`, `projects/convert.ts` (+ `targets.test.ts`, `subPositionKinds.test.ts`, `convert.test.ts`) | `docs/features/projects.md` ("Sub-positions"), `docs/features/data-storage.md` | `docs/history/projects.md`, `docs/history/data-storage.md` |
| Projects with only a name or only a receiver: the shown name (`projectName`: name, else receiver), `isUnnamed`, `lacksNameAndCode` | `projects/names.ts` (+ `names.test.ts`) | `docs/features/projects.md` ("Projects without a name") | `docs/history/projects.md` |
| Booking periods and labels (incl. `customRangeShape`) | `booking/period.ts` | `docs/features/booking-logic.md` | `docs/history/booking.md` |
| Booking table, booked state (day and week-level scope) | `booking/aggregate.ts`, `booking/items.ts`, `booking/line.ts`, `booking/periodTotals.ts`, `booking/booked.ts`, `booking/documentNo.ts` (SAP document numbers of booked cells, `cleanDocumentNo`; + test), `booking/segmentStatus.ts`, `booking/text.ts` (incl. `unknownPlaceholders`), `booking/textExample.ts` (+ test; booking text examples for explanations), `booking/profileGaps.ts` (`missingProfileFields`) | `docs/features/booking-logic.md` | `docs/history/booking.md` |
| Corrections after booking, default period, week segments cut by a period | `booking/correction.ts`, `booking/defaultPeriod.ts`, `booking/segmentCuts.ts` (+ `correction.test.ts`) | `docs/features/booking-logic.md` | `docs/history/booking.md` |
| Copy for SAP (TSV; `bookingLineName` "Project · Sub-position") | `booking/clipboard.ts` (sub-position lines: `booking/subPositions.test.ts`) | `docs/features/booking-logic.md` | - |
| Statistics | `stats/totals.ts`, `stats/series.ts`, `stats/projectUsage.ts` (optional range; per target: `targetUsage`, `recentTargetKeys`), `stats/allocationTotals.ts`, `stats/timeFigures.ts` | `docs/features/statistics-logic.md` | `docs/history/time-rules.md` |
| Uncredited time of a period (work outside the frame time; Timesheet month panel and Insights) | `stats/uncreditedTime.ts` (+ test) | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Why SAP credited a day differently (rule variants: frame edges, break, core time; shared by the app, the SAP check and `analyze:sap`); days that keep SAP's value where it differs, per day and period | `rules/creditReason.ts`, `stats/sapDifferences.ts` (+ test) | `docs/features/time-rules.md` ("Days with SAP's value") | `docs/history/time-rules.md` |
| Flextime and vacation over the years next to SAP's stored monthly balances (Prüfen › Gleitzeit und Urlaub): month-by-month flextime chain (days, payout, resets, other corrections; equals `flextimeBalance`), which SAP figure a month end is compared with (`sapMonthEnd`), where a difference arose, calendar years; vacation per vacation year at the last month SAP has | `stats/flexChain.ts`, `stats/flexChainSap.ts`, `stats/vacationChain.ts`, `stats/chainTypes.ts` (+ `balanceChain.test.ts`) | `docs/features/flextime-vacation-history.md` | `docs/history/import.md` |
| Any range by week segments, weekday averages (Insights) | `stats/rangeSegments.ts`, `stats/weekdayAverages.ts` (+ `rangeSegments.test.ts`) | `docs/features/statistics-logic.md` | `docs/history/insights.md` |
| Week segment / month summary (day + week-level hours, rest, share, booked) | `stats/segmentSummary.ts`, `stats/allocationSummary.ts` | `docs/features/statistics-logic.md` | `docs/history/timesheet.md` |
| "The week covers the days": what week-level hours cover of each day's rest, the open rest per day / segment, week-level hours beyond it (`weekCover`, `dayCoverOf`; display only) | `stats/weekCover.ts` (+ test) | `docs/features/statistics-logic.md`, `docs/features/timesheet.md` ("Week-level hours") | `docs/history/timesheet.md` |
| "Fill the rest" amounts (a day: its open rest after the week's cover) | `stats/fill.ts` | `docs/features/statistics-logic.md` | `docs/history/timesheet.md` |
| Project colours (own colour, else the category's; `projectColor`, `projectColorMap`) | `stats/projectColors.ts` (+ test) | `docs/DESIGN.md` | `docs/history/projects.md` |
| GFOS paste import | `importers/gfosPaste.ts`, `importers/gfosDiff.ts` | `docs/features/gfos-import.md` | `docs/history/import.md` |
| Text file bytes -> text (UTF-16 with / without BOM, UTF-8, Windows-1252) | `importers/decodeText.ts` (`decodeTextBytes`; tested in `projectList/parse.test.ts`) | `docs/features/project-list-import.md` | `docs/history/import.md` |
| Project list import: lines (AG / AF, typos, skip reasons), plan (duplicates, matching with / without "M"), apply (archived, default sub-positions), category preselection | `importers/projectList/` `parse.ts`, `plan.ts` (`matchKey`), `apply.ts` (`suggestedCategory`), `types.ts` (+ `parse.test.ts`, `plan.test.ts`) | `docs/features/project-list-import.md` | `docs/history/import.md` |
| SAP bookings import: list export lines (German hours, H / STD, corrections), period suggestion / range / week parts, receiver keys (with / without "M", projects on one cost center by booking text), matching to project + sub-position by ending, spreading by worked hours (largest remainder, exact per row), plan (replace / keep, the period), apply (project changes, week-level hours, booked records + correction) | `importers/sapBookings/` `parse.ts`, `guess.ts` (file name: "YYYY-MM_KWnn" week, document number, the suggestion), `period.ts`, `groups.ts` (files of one period add up, overlaps, document numbers), `receivers.ts`, `match.ts`, `spread.ts`, `plan.ts`, `applyProjects.ts`, `apply.ts`, `types.ts`, `planTypes.ts` (+ `parse.test.ts`, `spread.test.ts`, `plan.test.ts`, `existing.test.ts`, `apply.test.ts`, `oldYears.test.ts`, test data `sapTestData.ts`) | `docs/features/sap-bookings-import.md` | `docs/history/import.md` |
| Old Excel workbook: plan, project matching, apply, error codes | `importers/legacyPlan.ts` (+ test), `importers/legacyProjects.ts`, `importers/legacyApply.ts`, `importers/legacyError.ts`; result type `types/legacyImport.ts` | `docs/features/legacy-import.md` | `docs/history/import.md` |
| SAP time statement check: parser (sections, day lines with column positions, old / new layout, provisional days, short-time work, recognised labels, totals / transfers / wage types, tokens, decoding, error codes), comparison per day / period (kind-only days, frame cut), transfers against the monthly payout, fixes | `importers/sapStatement/` `parse.ts`, `dayBuild.ts` (one day from its lines), `periodBuild.ts` (new period, totals, lists, day number -> date), `weekSums.ts` (week total self-check), `dayLine.ts`, `sections.ts`, `tokens.ts`, `decode.ts`, `errors.ts`, `compareStampings.ts`, `compareDay.ts`, `dayFix.ts` (which fix a day gets, incl. "take kinds"), `absenceFix.ts` ("take absence": SAP label -> absence type), `frameCut.ts` (cut time from "Ist.o.pRZ" vs uncredited time), `comparePeriod.ts`, `payoutCheck.ts`, `fixes.ts` (incl. `carryOverFix`, `takeKindsEntry`, `takeAbsenceEntry`, `withoutReplacedAbsence`), `checkTypes.ts` (+ `parse.test.ts`, `parseOld.test.ts` with fixture `oldStatementFixture.ts` (old layout, short-time work), `compare.test.ts`, `payoutCheck.test.ts`, `awayStampings.test.ts`, `travelStampings.test.ts`, `absenceFix.test.ts`, fixture `statementFixture.ts`, test data `compareTestData.ts`); result type `types/sapStatement.ts`; remaining vacation at a date `rules/vacation.ts` (`vacationRemainingAt`) | `docs/features/sap-statement-check.md` | `docs/history/import.md` |
| SAP history analysis (developer command `npm run analyze:sap`: many old statements -> coverage, rules vs SAP per year, flextime chain, vacation, short-time work; aggregates only) | `importers/sapHistory/` `collect.ts` (also `collectStatements` for parsed statements), `dayRules.ts` (counts the shared reason search `rules/creditReason.ts`), `ruleStats.ts`, `balances.ts`, `analyze.ts`, `reportText.ts`, `reportBalances.ts`, `reportFormat.ts`, `types.ts`, `index.ts` (+ `history.test.ts`, test files `historyTestData.ts`); command `scripts/analyze/sapHistory.mts` | `docs/features/sap-history-analysis.md` | `docs/history/import.md` |
| Import of old years from many SAP time statements (pure logic: collect, days compare / fill with SAP's value, holidays as SAP has them, flextime chain with payout rows / months without payout / corrections and the junction to the old start, vacation carry-overs per year, SAP's monthly balances, preview, apply) | `importers/sapImport/` `plan.ts`, `source.ts`, `days.ts`, `dayFill.ts`, `holidays.ts`, `flextime.ts`, `flexSap.ts`, `payoutRows.ts`, `flexRows.ts`, `vacation.ts`, `sapBalances.ts`, `preview.ts`, `previewTypes.ts`, `apply.ts`, `types.ts`, `index.ts` (+ `plan.test.ts`, `flextime.test.ts`, `apply.test.ts`, `preview.test.ts`, `payoutRows.test.ts`, test data `sapImportTestData.ts`); stored type `types/sapBalances.ts` (`sapBalances.json`) | `docs/features/sap-old-years-import.md` | `docs/history/import.md` |
| Updates: version compare, release file names, the files of a release and the program-fingerprint compare (`releaseFiles.ts`, no imports: the release scripts run it), which program a package may run on (`program.ts`: fingerprint, else exact version), screen package rules (manifest, which releases, which packages start / stay), the state in one answer (`summarizeUpdates`) | `updates/version.ts`, `updates/releaseFiles.ts`, `updates/program.ts`, `updates/screenPackage.ts`, `updates/summary.ts` (+ `updates.test.ts`, `releaseFiles.test.ts`); types `types/updates.ts` | `docs/features/updates.md` | `docs/history/updates.md` |
| Backup file import error codes (main and browser preview -> translated text) | `importers/backupError.ts` (+ test) | `docs/features/settings.md` | `docs/history/settings.md` |
| Demo data | `demo/demoData.ts`, `demo/demoDays.ts`, `demo/demoSpecialDays.ts` (days with fixed clock times: uncredited time, core time, two days that keep SAP's value - not cut after 19:00, another break), `demo/demoLegacyImport.ts` (fictitious workbook result for the browser preview), `demo/demoSapStatement.ts` (fictitious SAP time statement of last month with deliberate differences; + test), `demo/demoSapDay.ts` (one day of it as SAP prints it), `demo/demoSapBookings.ts` (fictitious SAP bookings list exports in SAP's text shape), `demo/demoSapBookingsHistory.ts` (fictitious weekly SAP booked-hours files of old years for the browser preview with `?demoBookings`), `demo/demoSapBalances.ts` (fictitious SAP monthly balances in the demo data for Prüfen › Gleitzeit und Urlaub: one month without statement, last month from the demo statement), `demo/demoSapHistory.ts` (fictitious statements of three old years for Import > SAP-Zeitnachweise in the browser preview: payouts, a missing month, a reset, a month printed twice, provisional days; + test) with its days `demo/demoHistoryDays.ts`, `demo/statementWriter.ts` (writes a statement as fixed-width text, incl. provisional days), `demo/demoAllocations.ts`, `demo/demoWeekAllocations.ts`, `demo/demoProjects.ts`, `demo/rng.ts` | - | - |
| Test builders | `demo/fixtures.ts` | - | - |

## Main process (src/main)

Storage is pure Node (tests next to the code, temp folders); only the files marked
(E) import Electron. Doc: `docs/features/data-storage.md`, history:
`docs/history/data-storage.md`.

| Area | Files |
| ---- | ----- |
| Startup (lock, data folder incl. the dev-only sandbox switch `TIMELEDGER_SANDBOX`, backup, IPC, window) (E) | `index.ts`, `mainContext.ts`, `appPaths.ts` |
| Window, remembered size/position, save-on-close, mouse back / forward (`app-command`) (E) | `window.ts`, `windowState.ts`, `closeHandshake.ts` |
| No native title bar: overlay window controls and their colours (E) | `titleBar.ts`, `ipc/windowHandlers.ts` (`setWindowControlsColors`) |
| Safe JSON read/atomic write, timestamps | `storage/jsonFile.ts`, `storage/timestamp.ts` |
| Load/save the data folder, defaults merge | `storage/dataStore.ts`, `storage/normalize.ts` (+ `normalize.test.ts`: booking records with / without document number) |
| Format version, migrations (1 -> 2: sub-positions, backup `backups/before-format-2_*` first) | `storage/migrate.ts`, `storage/migrateSubPositions.ts` (+ test) |
| Data folder location, pointer file | `storage/paths.ts` |
| Backups, single-file backup format | `storage/backup.ts`, `storage/backupFile.ts` |
| Move data folder | `storage/moveData.ts` |
| IPC handlers (E) | `ipc/register.ts`, `ipc/dataHandlers.ts`, `ipc/systemHandlers.ts`, `ipc/windowHandlers.ts`, `ipc/fileHandlers.ts`, `ipc/legacyHandlers.ts`, `ipc/sapStatementHandlers.ts` (SAP time statement: dialog, read, parse), `ipc/sapStatementsHandlers.ts` (many statements for the import of old years: files dialog, folder (its top-level `.txt`), read one after the other, unreadable files only named; + test), `ipc/textFileHandlers.ts` (several text files: dialog (.txt, .xls), read, decode - project lists, SAP bookings), `ipc/dropHandlers.ts` (dropped files: paths from the preload, checked by `validate.ts` `expectDroppedPaths` (+ `validate.test.ts`), read by the same readers as the dialogs), `ipc/dialogs.ts`, `ipc/validate.ts`, `ipc/types.ts` |
| Old Excel workbook reader (exceljs; layout constants, cell values, projects, days, GFOS notes, holidays/profile) | `legacy/layout.ts`, `legacy/cellValue.ts`, `legacy/readProjects.ts`, `legacy/readDays.ts`, `legacy/readGfosNotes.ts`, `legacy/readExtras.ts`, `legacy/readWorkbook.ts` (+ test, `legacy/testWorkbook.ts`); doc `docs/features/legacy-import.md` |
| Updates (docs `docs/features/updates.md`, history `docs/history/updates.md`): state, check, restart / install (E) | `updates/updater.ts`, `updates/installer.ts` (fingerprint first, then electron-updater), `updates/updateConfig.ts` (repository, key, own fingerprint `out/installer-hash.txt`, test feed `TL_UPDATE_API`, 20 s), `updates/netFetch.ts`, `ipc/updateHandlers.ts` |
| Updates: which screen files start, the ready timer and fallback (E) | `updates/screenLoader.ts` |
| Updates, pure Node: unpacked packages and `state.json`, one screen check with a passed-in download, the installer layer's fingerprint question (`installerCheck.ts`), the zip (also used by the release script), computing the installer fingerprint, `app-settings.json`, `update.log`; a fake GitHub for the tests (`fakeFeed.ts`) | `updates/screenStore.ts`, `updates/screenCheck.ts`, `updates/installerCheck.ts`, `updates/zip.ts`, `updates/installerHash.ts`, `updates/appSettings.ts`, `updates/updateLog.ts`, `updates/fakeFeed.ts` (+ `zip.test.ts`, `screenCheck.test.ts`, `installerCheck.test.ts`, `updateFiles.test.ts`) |
| Test helper (temp folders) | `storage/testDir.ts` |

## Renderer data layer (src/renderer/data)

Everything screens need is exported from `src/renderer/data/index.ts`. Doc:
`docs/features/app-store.md`, history: `docs/history/data-storage.md`.

| Area | Files |
| ---- | ----- |
| API access, browser-preview fallback (`browserFiles.ts`: download, pick one file, pick several text files decoded, read dropped files and statements; `browserData.ts`: defaults for later documents, backup check, no updates; `browserApi.ts` `pickTextFiles` gives the fictitious weekly SAP bookings files with `?demoBookings`) | `api.ts`, `browserApi.ts`, `browserFiles.ts`, `browserData.ts` |
| Store state | `store.ts` |
| Undo/redo, `commit`, `batch` (labels are `undo.*` keys) | `history.ts` |
| Automatic saving | `persistence.ts` |
| Day actions (times, absence incl. a range of days and a whole-day absence that replaces times, note, import) | `actions/dayActions.ts`, `actions/dayData.ts` |
| Old Excel workbook import as one undo step | `actions/legacyImportActions.ts` |
| Project list import as one undo step (`importProjectLists`) | `actions/projectListActions.ts` |
| SAP bookings import as one undo step (`importSapBookings`) | `actions/sapBookingsActions.ts` |
| Import of old years from SAP time statements as one undo step (`importSapStatements`: days, holidays, flextime and vacation settings, corrections, `sapBalances`) | `actions/sapImportActions.ts` |
| Fixes of the SAP time statement check (take times, take kinds, take absence, take value (stores `workedOverrideSource: 'sapStatement'` and SAP's core-time violation when it is the reason; test `overrideSource.test.ts` with the wording per source), take transfer, cancel a month's payout, delete a doubled correction, take the flextime start value, adjust the vacation carry-over) | `actions/sapStatementActions.ts` |
| Project hours of a day (by target key: project or project + sub-position; `assertTarget`, `allocationRow`; fill the rest of a day / of every day of a segment `fillSegmentDays`) | `actions/allocationActions.ts` |
| Week-level project hours | `actions/weekAllocationActions.ts` |
| Projects, categories | `actions/projectActions.ts`, `actions/categoryActions.ts` |
| Sub-positions: give the projects of a kind the defaults, checks (`cleanSubPositions`, `isSubPositionReferenced`) | `actions/subPositionActions.ts` |
| Sub-positions in Settings: kinds, receiver beginnings (each in one kind), default lists per kind | `actions/subPositionKindActions.ts` (+ test) |
| Settings (incl. `setFlextimePayouts`, `setPayoutSkipped`) | `actions/settingsActions.ts` |
| Holidays, corrections, SAP booking records | `actions/ledgerActions.ts` |
| Load/replace data, `today` | `actions/dataActions.ts` |
| Folder, backups, clipboard, files (incl. `pickTextFiles`, `pickSapStatements`, `pickSapStatementFolder`, `openDroppedSapStatements`), window back / forward events (`onWindowNavigate`) | `actions/systemActions.ts` |
| Updates: the state from main, Check now, automatic check, restart (saves first), "screen files started" | `updates.ts` |
| Input checks | `actions/validate.ts` |
| Hooks for screens (incl. `useSapDifference`: a day's SAP value and reason; `useDayCover`: what the week-level hours cover of a day, for the day panel) | `derived/useStoreState.ts`, `derived/useDayHooks.ts`, `derived/useLedgerHooks.ts`, `derived/useProjectHooks.ts` |
| Pure versions of the hooks | `derived/selectors.ts` |
| Error text cleanup, `UserError` (translated input errors) | `errors.ts` |
| Test helper | `testSetup.ts` |

## Languages (src/renderer/i18n)

Doc: `docs/features/languages.md` (how to add a text, glossary), history:
`docs/history/languages.md`. Everything is exported from `i18n/index.ts`.

| Area | Files |
| ---- | ----- |
| Dictionaries (English = source of truth, German typed against it) | `en/*.ts`, `de/*.ts` (areas: common, shell, ui, domain (days, holidays, categories, undo, errors), timesheet, day, uncredited, sapDiff, projects, settings, subPositions, booking, insights, importer, projectList, sapBookings, sapBookingsMany, sapCheck, sapImport, balanceHistory (Prüfen › Gleitzeit und Urlaub), updates) |
| Key types, `translate`, `currentT` | `types.ts`, `translate.ts` |
| Current language, `<html lang>`, cached preference | `languageStore.ts` |
| Hooks for components | `useT.ts`, `useFormat.ts` |
| Number and date formatting by language | `format.ts` |
| Names of built-in holidays and categories | `displayNames.ts` |
| Tests: same keys, formatters, display names, no hard-coded text | `dictionaries.test.ts`, `format.test.ts`, `displayNames.test.ts`, `hardcodedText.test.ts` |

## UI components (src/renderer/ui)

Feature-agnostic design system; everything is exported from `ui/index.ts`. Doc:
`docs/DESIGN.md` (catalogue, tokens, colour meanings), history: `docs/history/design.md`.
Each component is a folder with `<Name>.tsx` + `<Name>.module.css`.

| Area | Files |
| ---- | ----- |
| Design tokens (incl. chart colours `--color-chart-*`, read-only cell tint `--color-surface-readonly`, split-week lines `--color-other-month-hatch`), global base styles | `styles/tokens.css`, `styles/base.css` |
| Buttons | `Button/`, `IconButton/` |
| Text-like inputs (shared look `Input/Input.module.css`) | `Input/TextInput.tsx`, `Input/TextArea.tsx`, `Input/Select.tsx`, `Input/DateInput.tsx`, `Input/CommitTextInput.tsx` (saves on Enter / leaving) |
| Hours / clock / whole-number inputs (commit on Enter/blur, Escape reverts) | `Input/HoursInput.tsx` (`allowNegative`), `Input/ClockInput.tsx`, `Input/NumberInput.tsx`, `Input/useCommitInput.ts` |
| "Not saved. <reason>" note when a commit input refuses its text | `Input/useRefusal.tsx`, `Input/RefusalNote.module.css` |
| Choice controls (SegmentedControl with an optional last segment "More ▾" and its menu) | `Checkbox/`, `Switch/`, `SegmentedControl/`, `Tabs/` |
| Form field wrapper | `Field/` |
| Searchable picker (heading rows inside a group: `isHeading`) | `Combobox/Combobox.tsx`, `Combobox/ComboboxPanel.tsx`, `Combobox/matchWords.ts` (+ test) |
| Display | `Badge/`, `Card/`, `Divider/`, `EmptyState/`, `Spinner/`, `Kbd/`, `Table/`, `Banner/`, `StatTile/`, `SplitBar/` |
| Drop area for files around an entry card (highlight while a file is dragged over the window, quiet line for a wrong type / too many), "a file is dragged" state and the window guard (a file dropped elsewhere never opens; installed in `main.tsx`) | `FileDrop/FileDropZone.tsx` (a place's own `max`; `tooManyExtra` adds a way on to the "too many" line), `FileDrop/fileDragState.ts`, `FileDrop/FileDrop.module.css`; checks in `@shared/util` `fileDrop.ts` |
| Floating layers | `Tooltip/`, `Popover/`, `Menu/Menu.tsx`, `Menu/DropdownMenu.tsx`, `Menu/useContextMenu.tsx`, `Modal/`, `Drawer/` |
| Confirm dialog (promise API) | `ConfirmDialog/confirm.ts`, `ConfirmDialog/ConfirmHost.tsx` |
| Toasts | `Toast/toast.ts`, `Toast/ToastViewport.tsx` |
| Internals: placement maths, layer stack, focus | `internal/position.ts` (+ test), `internal/useFloatingPosition.ts`, `internal/layerStack.ts`, `internal/useLayer.ts`, `internal/useFocusTrap.ts`, `internal/focus.ts`, `internal/usePopupTrigger.ts`, `internal/rovingKeys.ts`, `internal/useMergedRef.ts`, `internal/Portal.tsx`, `internal/cx.ts` |

## Shared domain components (src/renderer/common)

Components that know hours and projects; exported from `common/index.ts`. Doc:
`docs/DESIGN.md`.

| Area | Files |
| ---- | ----- |
| Hours display | `HoursValue/` |
| Project display | `ProjectLabel/ProjectLabel.tsx`, `ProjectLabel/CategoryDot.tsx` |
| Project colours (`useProjectColors`: projectId -> colour) | `ProjectColor/projectColor.ts` |
| Colour button with the fixed palette (categories, project dialog; "Like category" choice) | `ColourPicker/ColourPicker.tsx` (+ `.module.css`), `ColourPicker/palette.ts` (+ test) |
| Project picker (groups: Pinned (optional), Recent, categories; a project with sub-positions as heading + its sub-positions; a search finds archived projects, picking one restores it) | `ProjectPicker/ProjectPicker.tsx`, `ProjectPicker/useProjectPickerModel.tsx`, `ProjectPicker/projectGroups.ts` (+ test) |
| Create / edit project dialog (with the sub-position block for AF projects) | `ProjectFormDialog/ProjectFormDialog.tsx`, `ProjectFormDialog/SubPositionEditor.tsx` |
| Save status | `SaveIndicator/` |
| Note when profile fields used in SAP are empty | `ProfileGapNote/` |
| Uncredited time: quiet clickable line, list of days in minutes with the total in both notations (copy as text), its texts | `UncreditedTime/UncreditedLink.tsx`, `UncreditedTime/UncreditedDialog.tsx`, `UncreditedTime/uncreditedText.ts` (+ test; `totalText`), `UncreditedTime/UncreditedTime.module.css` |
| Days with SAP's value: the "SAP" mark, the quiet line "Credited differently by SAP" and its list of days (copy as text), the reason in words (sentence, with the difference, short, the Check's "Reason: …") | `SapDifference/SapMark.tsx`, `SapDifference/SapDiffLink.tsx`, `SapDifference/SapDiffDialog.tsx`, `SapDifference/sapDiffText.ts` (+ test), `SapDifference/SapDifference.module.css`; texts `i18n/*/sapDiff.ts` |
| Top-bar slot for views | `TopBarActions/TopBarActions.tsx` |
| Name of a vacation year ("2026" or "1 Sep 2026 – 31 Aug 2027") | `vacationYearLabel.ts` (`useVacationYearLabel`) |
| Updates: the dot of a ready update, the one restart action (toast when saving fails) | `Updates/UpdateDot.tsx` (+ `.module.css`), `Updates/useUpdateRestart.ts` |

## App shell (src/renderer/app)

Doc: `docs/features/app-shell.md`, history: `docs/history/design.md`.

| Area | Files |
| ---- | ----- |
| Root: load data, theme (incl. the window controls' colours), loading/error screens | `App.tsx`, `StartupScreens.tsx`, `theme.ts` |
| Layout, banners, toast/confirm hosts | `AppShell.tsx`, `AppShell.module.css` |
| View registry, navigation state (`params`: `date`, `periodKind`, `section`, `projectId`, `from`, `restore`), back / forward history and view snapshots; every screen keeps its place for the session (how each screen was last left, scroll position of the content area) | `views.ts`, `navStore.ts` (+ test; features may import this one), `screenMemory.ts`, `useContentScroll.ts` |
| Back / forward inputs: mouse side buttons, Alt+Left / Alt+Right, the window's app-command | `navInput.ts` (main side: `src/main/window.ts`, preload `onNavigate`) |
| Sidebar (top strip with the app icon) | `Sidebar/Sidebar.tsx`, `Sidebar/SidebarFooter.tsx`, `Sidebar/LanguageMenu.tsx`, `Sidebar/useSidebarCollapsed.ts` |
| Top bar (also the window's title bar: drag area, room for the window controls) and status chips | `TopBar/TopBar.tsx`, `TopBar/StatusChips.tsx`, `TopBar/StatusChip.tsx`, `TopBar/useStatusFigures.ts` |
| Global keyboard shortcuts | `shortcuts.ts` |
| Crash isolation per view | `ViewErrorBoundary.tsx` |
| "Version x is ready" question (once per version) | `UpdatePrompt.tsx` |

## Features

Paths relative to `src/renderer/`.

| Feature | UI | Logic | Doc | History |
| ------- | -- | ----- | --- | ------- |
| Timesheet | `features/timesheet/TimesheetView.tsx`, `TimesheetTopBar.tsx`, `BackLink.tsx` ("Back to Booking" after a link from another screen), `month/*` (year strip, month header, month panel, its booking footer, month figures, the month's payout line with "not paid out this month" `MonthPayoutLine.tsx`), `week/*` (one card per week: week line with numbers only (names in tooltips), header, "changed after booking" mark, header rows (`DayHeaderRow`, one day `DayHeadCell` with its own CSS) and Whole week / Total head cells, grid (hairlines; white input block, read-only tint), rows, hour cells (no frame at rest) incl. Whole week and their "Rest" hint, the other month's days of a split week (editable, set apart: `.otherMonth`), overtime value, over badge, day badges, day menu, Add project), `panel/*` (day panel: "What was this day?" `DayChoiceSection.tsx`, times, part-day absence and missing-hours note `PartDayAbsence.tsx`, whole-day meaning and old-data conflict `WholeDayAbsence.tsx`, several days `AbsenceRange.tsx`, the in-panel notice before deleting times `SwitchNotice.tsx`, result as a calculation `DayResultSection.tsx` + `ResultLine.tsx` + the taken-over value with SAP's mark and reason `TakenLine.tsx`, note), `state/*` (UI store incl. the waiting whole-day absence, week edits (fill every day, clear row, clear week - this month's days only; + test), the day's answer incl. confirm / cancel of deleting times `dayChoice.ts`, focus, menu, PageUp/PageDown) | `features/timesheet/logic/*.ts` (+ tests; day labels and tones: `logic/dayKinds.ts`; several-days limit and short day names: `logic/absenceRange.ts`; the day's answer, missing hours, what a whole-day absence removes and the notice sentence: `logic/dayChoice.ts`; lines of the result calculation and which wording names a taken-over value (`takenFrom`): `logic/dayResult.ts`; rule sentences: `logic/ruleNotes.ts`; the one rule mark of a day head: `logic/dayMark.ts`; the "SAP" mark's tooltip (replaces the rule mark): `logic/sapMark.ts`; split week, rest and cover of the part a shown day belongs to: `logic/splitWeek.ts`) | `docs/features/timesheet.md` | `docs/history/timesheet.md` |
| Booking | `features/booking/BookingView.tsx`, `BookingTopBar.tsx`, `useBookingModel.ts`, `useBookingCommands.ts`, `usePeriodTitle.ts` (period name in the UI language; custom ranges: `logic/periodTitle.ts`), `parts/*` (header, figures, notes, text field, custom range), `attention/*` (over-assigned, missing receiver, changed after booking), `table/*` (table card, table, rows with sources), `history/*`, `state/bookingUi.ts` (kept for the session incl. scroll position; snapshot for Back / Forward) | `features/booking/logic/*.ts` (+ tests: booking model, period choice, over-assigned weeks, lines, history) | `docs/features/booking.md` | `docs/history/booking.md` |
| Insights | `features/insights/InsightsView.tsx`, `InsightsTopBar.tsx`, `useInsightsModel.ts`, `state/insightsUi.ts`, `parts/*` (page header, figures row incl. the uncredited-time line, block frame, `periodTitle.ts`), `charts/*` (chart colours / axes / bucket labels `chartTheme.ts`, round-hour ticks incl. a balance axis `rangeTicks`, frame with hidden data table and stacked panels, tooltip, legend (also circle / square point markers), target marker, HTML bar list), `blocks/*` (Hours over time, By category, Top projects, Overtime and flextime (two panels) + its bar label `overtimeBarLabel.tsx`, Weekdays), `table/*` (project table, toolbar with CSV export, sortable header), `panel/*` (project side panel, its split by sub-position `SubPositionSplit.tsx`) | `features/insights/logic/*.ts` (+ tests: period, model incl. month-panel agreement, buckets, categories, table filter / sort, CSV; `charts/ticks.test.ts`) | `docs/features/insights.md` | `docs/history/insights.md` |
| Projects | `features/projects/ProjectsView.tsx`, `ProjectsTopBar.tsx`, `useProjectCommands.ts`, `list/*` (table, headings, rows, sub-position rows `SubPositionRows.tsx`, "Show all" row of a long group `MoreRowsRow.tsx`, marks, receiver with tooltip when cut), `categories/*` (categories dialog; its colour button is `ColourPicker` in `common/`), `state/projectsUi.ts` | `features/projects/logic/*.ts` (+ tests: list filter / sort / group, rows drawn per group, duplicate hints) | `docs/features/projects.md` | `docs/history/projects.md` |
| Import and Check | `features/importer/ImportView.tsx` (Import screen: tabs GFOS / SAP time statements / SAP bookings / Project list / Old Excel workbook, the tab via `params.section` and Back / Forward, backup hint), `CheckView.tsx` (Check screen: tabs SAP time statement / Flextime and vacation via `params.section` and Back / Forward; UI state `state/checkUi.ts`), `history/*` (Prüfen › Gleitzeit und Urlaub: empty state and segments `HistoryFlow.tsx`, flextime sentence / chart / year-month table `FlexHistory.tsx`, `FlexChart.tsx`, `FlexTable.tsx`, `FlexCells.tsx`, vacation `VacationHistory.tsx`, `VacationTable.tsx`, the sentence `SummaryLine.tsx`, `useMonthNames.ts`, CSS `History.module.css`), `useImportCommands.ts`, `state/importUi.ts`, `parts/AppliedBanner.tsx`, `gfos/*` (paste zone, pasted-text bar, preview, day table, interval list, skipped lines, nothing recognised), `excel/*` (entry, preview, summary rows, projects line, warnings), `useProjectListCommands.ts` + `state/projectListUi.ts` + `projectList/*` (project list import: flow with the "taken over" note, entry with paste field, preview, summary, New line with category pickers, lines to look at; CSS `ProjectList.module.css`, shares `excel/Excel.module.css` and `excel/SummaryRow.tsx`), `useSapBookingsCommands.ts` + `state/sapBookingsUi.ts` + `sapBookings/*` (SAP bookings import: flow with the "taken over" note, entry with paste field, preview, one block per period (`SapBookingsFile.tsx`, also the expanded detail of a list row), period choice, receivers without project, spread table and its rows, the choices for all files `SapBookingsChoices.tsx`, the compact list of many periods `SapBookingsPeriodList.tsx` + `SapBookingsPeriodRow.tsx`, the line "KW 40 → September 12 h · Oktober 28 h" of a week across two months `useMonthSplit.ts`; CSS `SapBookings.module.css`, `SapBookingsTable.module.css`, `SapBookingsList.module.css`), `useSapImportCommands.ts` + `state/sapImportUi.ts` + `sapImport/*` (import of old years from SAP time statements: flow with the done state, entry with files / folder / drop, preview with head and lead sentence, year table and total, year rows with months and the days SAP calculated differently, month strip with legend, "Was sonst passiert", done state; CSS `SapImport.module.css`), `useSapCommands.ts` + `sap/*` (SAP time statement check: entry (several files dropped: `ManyStatementsHint.tsx` "Zum Import"), results, period card, differing days, kind-only group `SapKindOnly.tsx`, balances with the uncredited-time row `SapFrameCutRow.tsx`, transfers, core-time violations, unreadable lines) | `features/importer/logic/*.ts` (+ `importLogic.test.ts`: GFOS rows / selection, Excel summary and warning texts, whether the "written" note still applies: `appliedNote.ts`; `sapLogic.test.ts`: SAP check sentences `sapText.ts`, rows and counts `sapModel.ts`; `projectListLogic.test.ts`: project list problem rows `projectListModel.ts`; `sapBookingsLogic.test.ts`: over weeks and why, years, month / week switch, how a week across two months splits (`monthSplit`), the note `sapBookingsModel.ts`; `sapBookingsMany.test.ts`: many files - row state, new / known projects, choices for all `sapBookingsMany.ts`; `sapImportLogic.test.ts`: strip, agreement, "changes anything", in effect `sapImportModel.ts`, cells, month step, stored notes `sapImportText.ts`, "Was sonst passiert" `sapImportOther.ts` + `sapImportOtherParts.ts`; `historyLogic.test.ts`: Gleitzeit und Urlaub - reset by note, short note, sentence target, differing years `historyModel.ts`) | `docs/features/gfos-import.md`, `docs/features/sap-old-years-import.md`, `docs/features/sap-bookings-import.md`, `docs/features/project-list-import.md`, `docs/features/legacy-import.md`, `docs/features/sap-statement-check.md`, `docs/features/flextime-vacation-history.md` | `docs/history/import.md` |
| Settings | `features/settings/SettingsView.tsx`, `SettingsNav.tsx`, `state/settingsUi.ts`, `parts/*` (section frame, shared CSS, corrections list (marks the corrections of `params.date` from a link in Prüfen), quiet warning line), `sections/*Section.tsx` (one per section) with `sections/timeRules/*`, `sections/flextime/*` (monthly payout rows, the rows in words `PayoutSummary.tsx`, months without payout `PayoutSkips.tsx`), `sections/vacation/*` (vacation year start), `SubPositionsSection.tsx` + `sections/subPositions/*` (one block per kind of project `SubPositionKindBlock.tsx`, receiver beginnings as chips `PrefixChips.tsx`, default sub-positions list, receiver example, "give them these" line `GiveDefaultsLine.tsx`, "Add project kind" `AddKind.tsx`), `sections/holidays/*`, `sections/booking/*`, `sections/data/*`, `sections/UpdatesSection.tsx` + `sections/updates/*` (browser preview, CSS) | `features/settings/logic/*.ts` (+ tests: time-rule checks, worked example, core time editing `coreTimeEdit.ts`, vacation years, backup summary, SAP preview, update texts `updateText.ts`) | `docs/features/settings.md` | `docs/history/settings.md` |
| UI gallery (dev only) | `features/gallery/GalleryView.tsx`, `GallerySection.tsx`, `sections/*Section.tsx` | - | `docs/DESIGN.md` | `docs/history/design.md` |
