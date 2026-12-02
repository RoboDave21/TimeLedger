/**
 * Shared components that know the TimeLedger domain (hours, projects, save
 * state). Feature-agnostic building blocks live in `@renderer/ui`.
 *   import { HoursValue, ProjectPicker } from '@renderer/common'
 */
export { HoursValue } from './HoursValue/HoursValue'
export type { HoursValueProps } from './HoursValue/HoursValue'
export { CategoryDot } from './ProjectLabel/CategoryDot'
export type { CategoryDotProps } from './ProjectLabel/CategoryDot'
export { ProjectLabel } from './ProjectLabel/ProjectLabel'
export type { ProjectLabelProps } from './ProjectLabel/ProjectLabel'
export { ProjectPicker, ProjectPickerPanel } from './ProjectPicker/ProjectPicker'
export type { ProjectPickerProps } from './ProjectPicker/ProjectPicker'
export type { ProjectPickerOptions } from './ProjectPicker/useProjectPickerModel'
export { buildProjectGroups } from './ProjectPicker/projectGroups'
export { SaveIndicator } from './SaveIndicator/SaveIndicator'
export type { SaveIndicatorProps } from './SaveIndicator/SaveIndicator'
export { TopBarActions, TopBarSlotContext } from './TopBarActions/TopBarActions'
export { ProjectFormDialog } from './ProjectFormDialog/ProjectFormDialog'
export type { ProjectFormDialogProps } from './ProjectFormDialog/ProjectFormDialog'
export { useProjectColors, PROJECT_OTHER_COLOR } from './ProjectColor/projectColor'
export { ColourPicker } from './ColourPicker/ColourPicker'
export type { ColourPickerProps } from './ColourPicker/ColourPicker'
export { CATEGORY_PALETTE, isPaletteColour, nextFreeColor } from './ColourPicker/palette'
export { useBookingColumnLabels } from './bookingColumnLabels'
export { ProfileGapNote } from './ProfileGapNote/ProfileGapNote'
export type { ProfileGapNoteProps } from './ProfileGapNote/ProfileGapNote'
export { UncreditedLink } from './UncreditedTime/UncreditedLink'
export type { UncreditedLinkProps } from './UncreditedTime/UncreditedLink'
export { UncreditedDialog } from './UncreditedTime/UncreditedDialog'
export type { UncreditedDialogProps } from './UncreditedTime/UncreditedDialog'
export { useVacationYearLabel } from './vacationYearLabel'
export { UpdateDot } from './Updates/UpdateDot'
export { useUpdateRestart } from './Updates/useUpdateRestart'
export { SpellingLine } from './Spellings/SpellingLine'
export type { SpellingLineProps } from './Spellings/SpellingLine'
export { SpellingsEditor } from './Spellings/SpellingsEditor'
export type { SpellingsEditorProps } from './Spellings/SpellingsEditor'
export {
  monthText,
  untilMonth,
  spellingRangeText,
  spellingTipLines,
  earlierLine
} from './Spellings/spellingText'
export { ManualMark } from './ManualCredit/ManualMark'
export type { ManualMarkProps } from './ManualCredit/ManualMark'
export { ManualCreditLink } from './ManualCredit/ManualCreditLink'
export type { ManualCreditLinkProps } from './ManualCredit/ManualCreditLink'
export { SapMark } from './SapDifference/SapMark'
export type { SapMarkProps } from './SapDifference/SapMark'
export { SapDiffLink } from './SapDifference/SapDiffLink'
export type { SapDiffLinkProps } from './SapDifference/SapDiffLink'
export { SapDiffDialog } from './SapDifference/SapDiffDialog'
export {
  sapReasonCheck,
  sapReasonSentence,
  sapReasonShort,
  sapReasonWithDelta
} from './SapDifference/sapDiffText'
export { MergeHint } from './ProjectMerge/MergeHint'
export type { MergeHintProps } from './ProjectMerge/MergeHint'
