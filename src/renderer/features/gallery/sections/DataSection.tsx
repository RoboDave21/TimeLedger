import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { useActiveProjects, useProjectUsage } from '@renderer/data'
import { HoursValue, ProjectLabel } from '@renderer/common'
import { Card, Divider, IconButton, Table, Td, Th, Tr } from '@renderer/ui'
import { GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

/** Card, Divider and the Table primitives, filled with the demo projects. */
export function DataSection() {
  const projects = useActiveProjects().slice(0, 8)
  const usage = useProjectUsage()
  const [selected, setSelected] = useState<string | null>(null)
  const total = projects.reduce((sum, p) => sum + (usage.get(p.id)?.totalHc ?? 0), 0)
  return (
    <GallerySection
      id="data"
      title="Data display"
      description="Numbers right-aligned with tabular digits; header sticks while scrolling."
    >
      <Card
        title="Projects"
        subtitle="Demo data, click a row to select it"
        padding="none"
        actions={<IconButton icon={Ellipsis} label="More" size="sm" />}
      >
        <Table maxHeight={260}>
          <thead>
            <tr>
              <Th>Project</Th>
              <Th>Code</Th>
              <Th numeric>Days</Th>
              <Th numeric>Hours</Th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const u = usage.get(p.id)
              return (
                <Tr key={p.id} selected={selected === p.id} onClick={() => setSelected(p.id)}>
                  <Td>
                    <ProjectLabel project={p} showCode={false} />
                  </Td>
                  <Td muted>{p.code || '-'}</Td>
                  <Td numeric>{u?.dayCount ?? 0}</Td>
                  <Td numeric>
                    <HoursValue hc={u?.totalHc ?? 0} zeroText="-" />
                  </Td>
                </Tr>
              )
            })}
            <Tr total>
              <Td>Total</Td>
              <Td />
              <Td />
              <Td numeric>
                <HoursValue hc={total} />
              </Td>
            </Tr>
          </tbody>
        </Table>
      </Card>
      <div className={styles.grid2}>
        <Card title="Card with header" subtitle="and subtitle">
          Content goes here. Cards group related content; do not nest them.
        </Card>
        <Card padding="sm">
          <span className={styles.muted}>Card without header, small padding</span>
          <Divider label="or" />
          <span className={styles.muted}>Divider with a label</span>
        </Card>
      </div>
    </GallerySection>
  )
}
