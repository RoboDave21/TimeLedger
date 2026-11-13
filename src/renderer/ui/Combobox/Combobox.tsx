import type { ReactElement } from 'react'
import type { Placement } from '../internal/position'
import { usePopupTrigger, type PopupTriggerProps } from '../internal/usePopupTrigger'
import { Popover } from '../Popover/Popover'
import { ComboboxPanel, type ComboboxPanelProps } from './ComboboxPanel'

export interface ComboboxProps<T> extends ComboboxPanelProps<T> {
  /** Renders the button that opens the list: `(p) => <Button {...p}>Add project</Button>`. */
  trigger: (props: PopupTriggerProps) => ReactElement
  /** Controlled open state (optional). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: Placement
  /** Popover width in px (default 340). */
  width?: number
  /** Close after a pick (default true). */
  closeOnSelect?: boolean
}

/**
 * A searchable picker: a trigger button opens a popover with a search field and
 * a grouped list. The query starts empty each time it opens. Generic - for
 * projects use ProjectPicker (common/), which builds the groups for you.
 */
export function Combobox<T>({
  trigger,
  open: openProp,
  onOpenChange,
  placement = 'bottom-start',
  width = 340,
  closeOnSelect = true,
  onSelect,
  footerAction,
  ...panel
}: ComboboxProps<T>) {
  const { open, setOpen, anchor, triggerProps } = usePopupTrigger('listbox', {
    open: openProp,
    onOpenChange
  })
  return (
    <>
      {trigger(triggerProps)}
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchor={anchor}
        placement={placement}
        style={{ width }}
      >
        <ComboboxPanel<T>
          {...panel}
          onSelect={(item) => {
            if (closeOnSelect) setOpen(false)
            onSelect(item)
          }}
          footerAction={
            footerAction &&
            ((query, count) => {
              const action = footerAction(query, count)
              if (!action) return null
              return {
                ...action,
                onSelect: () => {
                  setOpen(false)
                  action.onSelect()
                }
              }
            })
          }
        />
      </Popover>
    </>
  )
}
