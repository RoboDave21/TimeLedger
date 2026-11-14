/**
 * Button showing a colour; opens a small popover with the fixed palette.
 * Used for categories (Projects > Categories) and projects (project dialog).
 * A colour from older data that is not in the palette stays shown as
 * "Current colour" until another one is picked. With `inherit`, the first
 * choice is "Like category" (value null): the project follows its category.
 */
import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Popover, cx } from '@renderer/ui'
import { CATEGORY_PALETTE, isPaletteColour, sameColour } from './palette'
import styles from './ColourPicker.module.css'

export interface ColourPickerProps {
  /** The chosen colour; null = the `inherit` choice. */
  value: string | null
  onChange: (hex: string | null) => void
  /** Accessible name of the button, e.g. "Colour of Offers". */
  label: string
  /** Offer a first choice that stores no colour, shown with this colour and name. */
  inherit?: { colour: string | null; name: string }
}

const NEUTRAL = 'var(--color-project-other)'

export function ColourPicker({ value, onChange, label, inherit }: ColourPickerProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const shown = value ?? inherit?.colour ?? NEUTRAL
  const choices = [
    ...(value === null || isPaletteColour(value)
      ? []
      : [{ hex: value, name: t('projects.categories.colours.custom') }]),
    ...CATEGORY_PALETTE.map((c) => ({
      hex: c.hex,
      name: t(`projects.categories.colours.${c.key}`)
    }))
  ]
  const pick = (hex: string | null): void => {
    setOpen(false)
    if (hex !== value) onChange(hex)
    button.current?.focus()
  }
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
        <span className={styles.swatch} style={{ background: shown }} />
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
          {inherit && (
            <button
              type="button"
              className={cx(styles.inheritItem, value === null && styles.paletteSelected)}
              aria-pressed={value === null}
              onClick={() => pick(null)}
            >
              <span className={styles.swatch} style={{ background: inherit.colour ?? NEUTRAL }}>
                {value === null && <Check size={12} aria-hidden className={styles.swatchCheck} />}
              </span>
              {inherit.name}
            </button>
          )}
          {choices.map((c) => {
            const selected = value !== null && sameColour(c.hex, value)
            return (
              <button
                key={c.hex}
                type="button"
                className={cx(styles.paletteItem, selected && styles.paletteSelected)}
                aria-label={c.name}
                aria-pressed={selected}
                title={c.name}
                onClick={() => pick(c.hex)}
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
