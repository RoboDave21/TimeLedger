import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Renders children at the end of <body> so floating layers escape overflow and stacking. */
export function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body)
}
