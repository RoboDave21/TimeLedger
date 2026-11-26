/**
 * Feature-agnostic UI components (the design system). Screens import from here:
 *   import { Button, Card, HoursInput, toast } from '@renderer/ui'
 * Catalogue with when-to-use notes: docs/DESIGN.md. Live preview: the "UI gallery" view.
 */

// Actions
export { Button } from './Button/Button'
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button/Button'
export { IconButton } from './IconButton/IconButton'
export type { IconButtonProps } from './IconButton/IconButton'

// Inputs
export { TextInput } from './Input/TextInput'
export type { TextInputProps } from './Input/TextInput'
export { TextArea } from './Input/TextArea'
export type { TextAreaProps } from './Input/TextArea'
export { Select } from './Select/Select'
export type { SelectProps, SelectOption } from './Select/Select'
export { DateInput } from './Input/DateInput'
export type { DateInputProps } from './Input/DateInput'
export { HoursInput } from './Input/HoursInput'
export type { HoursInputProps } from './Input/HoursInput'
export { ClockInput } from './Input/ClockInput'
export type { ClockInputProps } from './Input/ClockInput'
export { CommitTextInput } from './Input/CommitTextInput'
export type { CommitTextInputProps } from './Input/CommitTextInput'
export { NumberInput } from './Input/NumberInput'
export type { NumberInputProps } from './Input/NumberInput'
export { Checkbox } from './Checkbox/Checkbox'
export type { CheckboxProps } from './Checkbox/Checkbox'
export { Switch } from './Switch/Switch'
export type { SwitchProps } from './Switch/Switch'
export { SegmentedControl } from './SegmentedControl/SegmentedControl'
export type {
  SegmentedControlProps,
  SegmentMore,
  SegmentOption
} from './SegmentedControl/SegmentedControl'
export { Tabs } from './Tabs/Tabs'
export type { TabsProps, TabItem } from './Tabs/Tabs'
export { Field } from './Field/Field'
export type { FieldProps } from './Field/Field'
export { Combobox } from './Combobox/Combobox'
export type { ComboboxProps } from './Combobox/Combobox'
export { ComboboxPanel } from './Combobox/ComboboxPanel'
export type {
  ComboboxPanelProps,
  ComboboxGroup,
  ComboboxFooterAction
} from './Combobox/ComboboxPanel'
export { matchesAllWords, queryWords } from './Combobox/matchWords'

// Display
export { Badge } from './Badge/Badge'
export type { BadgeProps, Tone } from './Badge/Badge'
export { Card } from './Card/Card'
export type { CardProps } from './Card/Card'
export { Divider } from './Divider/Divider'
export type { DividerProps } from './Divider/Divider'
export { EmptyState } from './EmptyState/EmptyState'
export type { EmptyStateProps } from './EmptyState/EmptyState'
export { Spinner } from './Spinner/Spinner'
export type { SpinnerProps } from './Spinner/Spinner'
export { Kbd } from './Kbd/Kbd'
export type { KbdProps } from './Kbd/Kbd'
export { Table, Th, Td, Tr } from './Table/Table'
export type { TableProps, ThProps, TdProps, TrProps } from './Table/Table'
export { FileDropZone } from './FileDrop/FileDropZone'
export type { FileDropZoneProps } from './FileDrop/FileDropZone'
export { installFileDropGuard } from './FileDrop/fileDragState'
export { Banner } from './Banner/Banner'
export type { BannerProps, BannerTone } from './Banner/Banner'
export { StatTile } from './StatTile/StatTile'
export { SplitBar } from './SplitBar/SplitBar'
export type { SplitBarProps, SplitBarSegment } from './SplitBar/SplitBar'
export type { StatTileProps } from './StatTile/StatTile'

// Floating layers and feedback
export { Tooltip } from './Tooltip/Tooltip'
export type { TooltipProps } from './Tooltip/Tooltip'
export { Popover } from './Popover/Popover'
export type { PopoverProps } from './Popover/Popover'
export { Menu } from './Menu/Menu'
export type { MenuProps, MenuEntry, MenuItemDef } from './Menu/Menu'
export { DropdownMenu } from './Menu/DropdownMenu'
export type { DropdownMenuProps } from './Menu/DropdownMenu'
export { useContextMenu } from './Menu/useContextMenu'
export type { OpenContextMenu } from './Menu/useContextMenu'
export { Modal } from './Modal/Modal'
export type { ModalProps } from './Modal/Modal'
export { Drawer } from './Drawer/Drawer'
export type { DrawerProps } from './Drawer/Drawer'
export { confirm } from './ConfirmDialog/confirm'
export type { ConfirmOptions } from './ConfirmDialog/confirm'
export { ConfirmHost } from './ConfirmDialog/ConfirmHost'
export { toast } from './Toast/toast'
export type { ToastOptions, ToastTone } from './Toast/toast'
export { ToastViewport } from './Toast/ToastViewport'

// Helpers for building new components
export { cx } from './internal/cx'
export { hasModalLayer } from './internal/layerStack'
export type { Placement } from './internal/position'
export type { Anchor } from './internal/useFloatingPosition'
export type { PopupTriggerProps } from './internal/usePopupTrigger'
