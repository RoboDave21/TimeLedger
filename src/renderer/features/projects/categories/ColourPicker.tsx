/**
 * Button showing a category's colour; opens a small popover with the fixed
 * palette. A colour from older data that is not in the palette stays shown
 * as "Current colour" until another one is picked.
 */
import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Popover, cx } from '@renderer/ui'
import { CATEGORY_PALETTE, isPaletteColour, sameColour } from '../logic/categoryPalette'
import styles from './CategoriesDialog.module.css'

export interface ColourPickerProps {
  value: string
  onChange: (hex: string) => void
  /** Accessible name of the button, e.g. "Colour of Offers". */
  label: string
}

export function ColourPicker({ value, onChange, label }: ColourPickerProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const choices = [
    ...(isPaletteColour(value)
      ? []
      : [{ hex: value, name: t('projects.categories.colours.custom') }]),
    ...CATEGORY_PALETTE.map((c) => ({
      hex: c.hex,
      name: t(`projects.categories.colours.${c.key}`)
    }))
  ]
  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.colourButton}
        aria-label={label}
        title={label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.swatch} style={{ background: value }} />
      </button>
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchor={button.current}
        placement="bottom-start"
        aria-label={t('projects.categories.colourList')}
      >
        <div
          className={styles.palette}
          role="group"
          aria-label={t('projects.categories.colourList')}
        >
          {choices.map((c) => {
            const selected = sameColour(c.hex, value)
            return (
              <button
                key={c.hex}
                type="button"
                className={cx(styles.paletteItem, selected && styles.paletteSelected)}
                aria-label={c.name}
                aria-pressed={selected}
                title={c.name}
                onClick={() => {
                  setOpen(false)
                  if (!selected) onChange(c.hex)
                  button.current?.focus()
                }}
              >
                <span className={styles.swatch} style={{ background: c.hex }}>
                  {selected && <Check size={12} aria-hidden className={styles.swatchCheck} />}
                </span>
              </button>
            )
          })}
        </div>
      </Popover>
    </>
  )
}
