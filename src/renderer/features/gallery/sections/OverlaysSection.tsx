import { useState } from 'react'
import { Copy, Pencil, SlidersHorizontal, Trash } from 'lucide-react'
import {
  Button,
  Checkbox,
  confirm,
  Drawer,
  Field,
  HoursInput,
  Modal,
  Popover,
  TextInput,
  toast,
  Tooltip,
  useContextMenu
} from '@renderer/ui'
import { ProjectPicker } from '@renderer/common'
import { GalleryRow, GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

/** Tooltip, Popover, context menu, Modal, Drawer, confirm(). */
export function OverlaysSection() {
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [drawer, setDrawer] = useState<'none' | 'plain' | 'modal'>('none')
  const ctx = useContextMenu()

  const askDelete = async (): Promise<void> => {
    const ok = await confirm({
      title: 'Delete project "Alpha"?',
      message: 'It has no hours recorded. This cannot be undone with Ctrl+Z after a restart.',
      confirmLabel: 'Delete',
      tone: 'danger'
    })
    toast.info(ok ? 'Confirmed' : 'Cancelled')
  }

  return (
    <GallerySection
      id="overlays"
      title="Overlays"
      description="Escape closes the top-most layer only."
    >
      <GalleryRow label="Tooltip">
        <Tooltip content="Copies the table in SAP column order" shortcut="Ctrl+Shift+C">
          <Button icon={Copy}>Hover or focus me</Button>
        </Tooltip>
        <Tooltip content="Shown below" placement="bottom">
          <Button variant="ghost">Bottom</Button>
        </Tooltip>
      </GalleryRow>
      <GalleryRow label="Popover">
        <Button
          icon={SlidersHorizontal}
          aria-expanded={popoverAnchor !== null}
          onClick={(e) => setPopoverAnchor(popoverAnchor ? null : e.currentTarget)}
        >
          Filters
        </Button>
        <Popover
          open={popoverAnchor !== null}
          anchor={popoverAnchor}
          onClose={() => setPopoverAnchor(null)}
          aria-label="Filters"
        >
          <div className={styles.popoverBody}>
            <Checkbox checked onChange={() => undefined} label="Only days with hours to assign" />
            <Checkbox
              checked={false}
              onChange={() => undefined}
              label="Include archived projects"
            />
            <Button size="sm" variant="primary" onClick={() => setPopoverAnchor(null)}>
              Apply
            </Button>
          </div>
        </Popover>
      </GalleryRow>
      <GalleryRow label="Context menu">
        <div
          className={styles.contextArea}
          onContextMenu={(e) =>
            ctx.open(e, [
              { label: 'Edit', icon: Pencil, onSelect: () => toast.info('Edit') },
              { label: 'Copy', icon: Copy, shortcut: 'Ctrl+C', onSelect: () => toast.info('Copy') },
              { type: 'separator' },
              { label: 'Vacation', dot: 'var(--color-kind-vacation-dot)', onSelect: () => undefined },
              { label: 'Sick', dot: 'var(--color-kind-health-dot)', onSelect: () => undefined },
              { type: 'separator' },
              { label: 'Delete', icon: Trash, tone: 'danger', onSelect: () => void askDelete() }
            ])
          }
        >
          Right-click here
        </div>
        {ctx.menu}
      </GalleryRow>
      <GalleryRow label="Dialogs">
        <Button onClick={() => setModalOpen(true)}>Open modal</Button>
        <Button onClick={() => setDrawer('plain')}>Open drawer</Button>
        <Button onClick={() => setDrawer('modal')}>Open modal drawer</Button>
        <Button variant="danger" onClick={() => void askDelete()}>
          confirm() danger
        </Button>
        <Button
          onClick={() =>
            void confirm({
              title: 'Replace all data?',
              message: 'Loads the backup.',
              confirmLabel: 'Replace'
            }).then((ok) => toast.info(String(ok)))
          }
        >
          confirm() default
        </Button>
      </GalleryRow>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New project"
        description="Projects are what hours are booked to."
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Create
            </Button>
          </>
        }
      >
        <div className={styles.popoverBody}>
          <Field label="Name">
            <TextInput data-autofocus="" placeholder="e.g. Alpha migration" />
          </Field>
          <Field label="Similar to" hint="A picker inside a modal: Escape closes the picker first.">
            <ProjectPicker onSelect={(id) => toast.info(`Picked ${id}`)} />
          </Field>
        </div>
      </Modal>

      <Drawer
        open={drawer !== 'none'}
        modal={drawer === 'modal'}
        onClose={() => setDrawer('none')}
        title="Project details"
        subtitle={
          drawer === 'modal' ? 'Modal drawer: the page is blocked' : 'The page behind stays usable'
        }
        footer={
          <Button variant="primary" onClick={() => setDrawer('none')}>
            Done
          </Button>
        }
      >
        <div className={styles.popoverBody}>
          <Field label="Name">
            <TextInput defaultValue="Alpha migration" />
          </Field>
          <Field label="Hours">
            <HoursInput value={850} onCommit={() => undefined} />
          </Field>
        </div>
      </Drawer>
    </GallerySection>
  )
}
