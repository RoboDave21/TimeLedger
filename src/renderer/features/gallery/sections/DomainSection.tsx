import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  useCategories,
  useProjects,
  useProjectsById,
  useRecentProjectIds,
  useToday
} from '@renderer/data'
import {
  CategoryDot,
  HoursValue,
  ProjectLabel,
  ProjectPicker,
  SaveIndicator
} from '@renderer/common'
import { Button, Combobox, matchesAllWords, queryWords, toast } from '@renderer/ui'
import { GalleryRow, GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

const FRUITS = [
  'Apple',
  'Apricot',
  'Banana',
  'Cherry',
  'Grape',
  'Lemon',
  'Mango',
  'Orange',
  'Peach',
  'Pear'
]

/** HoursValue, CategoryDot, ProjectLabel, ProjectPicker, SaveIndicator, generic Combobox. */
export function DomainSection() {
  const categories = useCategories()
  const projects = useProjects()
  const byId = useProjectsById()
  const today = useToday()
  const recent = useRecentProjectIds(today, 30)
  const [picked, setPicked] = useState<string[]>([])
  const active = projects.find((p) => p.status === 'active')
  const archived = projects.find((p) => p.status === 'archived')
  return (
    <GallerySection
      id="domain"
      title="Domain components"
      description="From @renderer/common - they know hours and projects."
    >
      <GalleryRow label="HoursValue">
        <HoursValue hc={850} />
        <HoursValue hc={850} unit />
        <HoursValue hc={850} decimals={1} />
        <HoursValue hc={850} trimZeros />
        <HoursValue hc={1425} showPlus toneBySign />
        <HoursValue hc={-375} toneBySign />
        <HoursValue hc={0} />
        <HoursValue hc={0} zeroText="-" />
        <HoursValue hc={125} tone="warning" unit />
      </GalleryRow>
      <GalleryRow label="CategoryDot">
        {categories.map((c) => (
          <span key={c.id} className={styles.legendItem}>
            <CategoryDot category={c} size="md" />
            {c.name}
          </span>
        ))}
      </GalleryRow>
      <GalleryRow label="ProjectLabel">
        {active && <ProjectLabel project={active} />}
        {archived && <ProjectLabel project={archived} />}
      </GalleryRow>
      <GalleryRow label="ProjectPicker">
        <ProjectPicker
          recentIds={recent}
          excludeIds={picked}
          onSelect={(id) => setPicked((list) => [...list, id])}
          onCreate={(name) => toast.info(`Would create "${name}"`)}
        />
        <ProjectPicker
          includeArchived
          onSelect={(id) => toast.info(`Picked ${byId.get(id)?.name ?? id}`)}
          trigger={(p) => <Button {...p}>Including archived</Button>}
        />
        {picked.map((id) => {
          const p = byId.get(id)
          return p ? <ProjectLabel key={id} project={p} /> : null
        })}
      </GalleryRow>
      <GalleryRow label="Combobox">
        <Combobox<string>
          aria-label="Fruits"
          getGroups={(q) => [
            { key: 'all', items: FRUITS.filter((f) => matchesAllWords(f, queryWords(q))) }
          ]}
          getKey={(f) => f}
          renderItem={(f) => f}
          onSelect={(f) => toast.info(f)}
          footerAction={(q, n) =>
            q && n === 0 ? { label: `Add "${q}"`, icon: Plus, onSelect: () => toast.info(q) } : null
          }
          trigger={(p) => <Button {...p}>Generic combobox</Button>}
          width={240}
        />
      </GalleryRow>
      <GalleryRow label="SaveIndicator">
        <SaveIndicator />
        <SaveIndicator compact />
      </GalleryRow>
    </GallerySection>
  )
}
