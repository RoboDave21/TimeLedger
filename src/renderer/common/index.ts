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
export { projectColorVar, useProjectColors, PROJECT_OTHER_COLOR } from './ProjectColor/projectColor'
export { useBookingColumnLabels } from './bookingColumnLabels'
export { ProfileGapNote } from './ProfileGapNote/ProfileGapNote'
export type { ProfileGapNoteProps } from './ProfileGapNote/ProfileGapNote'
