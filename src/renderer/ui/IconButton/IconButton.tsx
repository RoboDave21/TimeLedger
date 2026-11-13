import type { ButtonHTMLAttributes, Ref } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Button, type ButtonSize } from '../Button/Button'
import type { Placement } from '../internal/position'
import { Tooltip } from '../Tooltip/Tooltip'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon
  /** Required: read by screen readers and shown as tooltip. */
  label: string
  /** Shortcut shown in the tooltip, e.g. "Ctrl+Z". */
  shortcut?: string
  variant?: 'ghost' | 'secondary' | 'primary' | 'danger'
  size?: ButtonSize
  tooltipPlacement?: Placement
  /** Marks a toggle button as pressed (aria-pressed + accent colour). */
  pressed?: boolean
  ref?: Ref<HTMLButtonElement>
}

/** A square button with only an icon. Always has a label (tooltip + aria-label). */
export function IconButton({
  icon,
  label,
  shortcut,
  variant = 'ghost',
  size = 'md',
  tooltipPlacement = 'top',
  pressed,
  style,
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip content={label} shortcut={shortcut} placement={tooltipPlacement} describe={false}>
      <Button
        variant={variant}
        size={size}
        icon={icon}
        aria-label={label}
        aria-pressed={pressed}
        style={pressed ? { color: 'var(--color-accent-fg)', ...style } : style}
        {...rest}
      />
    </Tooltip>
  )
}
