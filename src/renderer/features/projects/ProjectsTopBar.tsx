/**
 * Controls of the Projects screen in the app's top bar: search, Active /
 * Archived / All, Categories, New project. In narrow windows the search gets
 * shorter and Categories shows only its icon (name in the tooltip); when the
 * top bar still has too little room, New project shows only its icon too.
 */
import { FolderTree, Plus, Search } from 'lucide-react'
import { TopBarActions } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Button, SegmentedControl, TextInput, Tooltip } from '@renderer/ui'
import type { StatusFilter } from './logic/projectList'
import { setQuery, setStatus, useProjectsUi } from './state/projectsUi'
import styles from './ProjectsView.module.css'

export interface ProjectsTopBarProps {
  onNewProject: () => void
  onCategories: () => void
}

export function ProjectsTopBar({ onNewProject, onCategories }: ProjectsTopBarProps) {
  const t = useT()
  const query = useProjectsUi((s) => s.query)
  const status = useProjectsUi((s) => s.status)
  return (
    <TopBarActions>
      <div className={styles.topBar}>
        <TextInput
          size="sm"
          type="search"
          icon={Search}
          className={styles.search}
          value={query}
          placeholder={t('projects.search')}
          aria-label={t('projects.searchLabel')}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.preventDefault()
              setQuery('')
            }
          }}
        />
        <SegmentedControl<StatusFilter>
          size="sm"
          aria-label={t('projects.filterLabel')}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'active', label: t('projects.filter.active') },
            { value: 'archived', label: t('projects.filter.archived') },
            { value: 'all', label: t('projects.filter.all') }
          ]}
        />
        <Tooltip content={t('projects.categoriesButton')}>
          <Button
            size="sm"
            icon={FolderTree}
            onClick={onCategories}
            aria-label={t('projects.categoriesButton')}
          >
            <span className={styles.categoriesLabel}>{t('projects.categoriesButton')}</span>
          </Button>
        </Tooltip>
        <Tooltip content={t('projects.newProject')}>
          <Button
            size="sm"
            variant="primary"
            icon={Plus}
            onClick={onNewProject}
            aria-label={t('projects.newProject')}
          >
            <span className={styles.newProjectLabel}>{t('projects.newProject')}</span>
          </Button>
        </Tooltip>
      </div>
    </TopBarActions>
  )
}
