import type { ReactNode } from 'react'
import styles from './Gallery.module.css'

/** A titled block of the gallery. */
export function GallerySection({
  id,
  title,
  description,
  children
}: {
  id: string
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section
      id={`gallery-${id}`}
      className={styles.section}
      aria-labelledby={`gallery-${id}-title`}
    >
      <h2 id={`gallery-${id}-title`}>{title}</h2>
      {description && <p className={styles.description}>{description}</p>}
      <div className={styles.sectionBody}>{children}</div>
    </section>
  )
}

/** A labelled row of examples. */
export function GalleryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <h4 className={styles.rowLabel}>{label}</h4>
      <div className={styles.rowItems}>{children}</div>
    </div>
  )
}
