import type { ReactElement } from 'react'
import type { Placement } from '../internal/position'
import { usePopupTrigger, type PopupTriggerProps } from '../internal/usePopupTrigger'
import { Menu, type MenuEntry } from './Menu'

export interface DropdownMenuProps {
  items: MenuEntry[]
  /** Renders the button; spread the given props onto it: `(p) => <IconButton {...p} ... />`. */
  trigger: (props: PopupTriggerProps) => ReactElement
  placement?: Placement
  'aria-label'?: string
}

/** A button that opens a Menu below it (e.g. a "more actions" ⋯ button). */
export function DropdownMenu({
  items,
  trigger,
  placement = 'bottom-end',
  ...aria
}: DropdownMenuProps) {
  const { open, setOpen, anchor, triggerProps } = usePopupTrigger('menu')
  return (
    <>
      {trigger(triggerProps)}
      <Menu
        open={open}
        onClose={() => setOpen(false)}
        anchor={anchor}
        items={items}
        placement={placement}
        aria-label={aria['aria-label']}
      />
    </>
  )
}
