import type { ReactElement } from 'react'
import { Plus } from 'lucide-react'
import type { PickerItem } from './projectGroups'
import {
  Button,
  Combobox,
  ComboboxPanel,
  type Placement,
  type PopupTriggerProps
} from '@renderer/ui'
import { useT } from '@renderer/i18n'
import { useProjectPickerModel, type ProjectPickerOptions } from './useProjectPickerModel'

export interface ProjectPickerProps extends ProjectPickerOptions {
  /** Custom trigger; default is a small ghost "Add project" button. */
  trigger?: (props: PopupTriggerProps) => ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: Placement
}

/**
 * Pick a project from a searchable popover: Pinned, Recent, then by category.
 * Search matches name and code. Use this wherever the user chooses a project.
 */
export function ProjectPicker({
  trigger,
  open,
  onOpenChange,
  placement,
  ...opts
}: ProjectPickerProps) {
  const model = useProjectPickerModel(opts)
  const t = useT()
  return (
    <Combobox<PickerItem>
      {...model}
      open={open}
      onOpenChange={onOpenChange}
      placement={placement}
      trigger={
        trigger ??
        ((p) => (
          <Button {...p} variant="ghost" size="sm" icon={Plus}>
            {t('ui.projects.addProject')}
          </Button>
        ))
      }
    />
  )
}

/** The same list without a popover, for use inside a Drawer or Modal. */
export function ProjectPickerPanel(opts: ProjectPickerOptions) {
  const model = useProjectPickerModel(opts)
  return <ComboboxPanel<PickerItem> {...model} />
}
