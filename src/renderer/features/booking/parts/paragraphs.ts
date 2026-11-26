/** Texts as paragraphs for the message of a `confirm()` question. */
import { createElement, type ReactNode } from 'react'

export function paragraphs(texts: string[]): ReactNode {
  return createElement(
    'div',
    null,
    texts.map((text, i) => createElement('p', { key: i }, text))
  )
}
