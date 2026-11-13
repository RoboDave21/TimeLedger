import { ChevronDown, Copy, Ellipsis, Pencil, Plus, Trash } from 'lucide-react'
import { Button, DropdownMenu, IconButton, Kbd, toast } from '@renderer/ui'
import { GalleryRow, GallerySection } from '../GallerySection'

/** Buttons, icon buttons, dropdown menu, key caps. */
export function ActionsSection() {
  return (
    <GallerySection id="actions" title="Actions" description="One primary button per area.">
      <GalleryRow label="Variants">
        <Button variant="primary">Primary</Button>
        <Button>Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
      </GalleryRow>
      <GalleryRow label="Small">
        <Button variant="primary" size="sm">
          Primary
        </Button>
        <Button size="sm">Secondary</Button>
        <Button variant="ghost" size="sm" icon={Plus}>
          Add project
        </Button>
        <Button variant="danger" size="sm">
          Delete
        </Button>
      </GalleryRow>
      <GalleryRow label="Icons, states">
        <Button variant="primary" icon={Copy}>
          Copy for SAP
        </Button>
        <Button iconEnd={ChevronDown}>Period</Button>
        <Button variant="primary" loading>
          Saving
        </Button>
        <Button disabled>Disabled</Button>
        <Button variant="primary" disabled>
          Disabled
        </Button>
      </GalleryRow>
      <GalleryRow label="IconButton">
        <IconButton icon={Pencil} label="Edit" />
        <IconButton icon={Copy} label="Copy" shortcut="Ctrl+C" />
        <IconButton icon={Trash} label="Delete" variant="danger" />
        <IconButton icon={Plus} label="Add" variant="secondary" />
        <IconButton icon={Pencil} label="Edit (small)" size="sm" />
        <IconButton icon={Pencil} label="Disabled" disabled />
      </GalleryRow>
      <GalleryRow label="DropdownMenu">
        <DropdownMenu
          aria-label="Row actions"
          trigger={(p) => <IconButton {...p} icon={Ellipsis} label="More actions" />}
          items={[
            { label: 'Edit', icon: Pencil, shortcut: 'Enter', onSelect: () => toast.info('Edit') },
            { label: 'Duplicate', icon: Copy, onSelect: () => toast.info('Duplicate') },
            { label: 'Disabled item', disabled: true, onSelect: () => undefined },
            { type: 'separator' },
            { label: 'Delete', icon: Trash, tone: 'danger', onSelect: () => toast.error('Deleted') }
          ]}
        />
        <DropdownMenu
          placement="bottom-start"
          trigger={(p) => (
            <Button {...p} iconEnd={ChevronDown}>
              Export
            </Button>
          )}
          items={[
            { label: 'Copy for SAP', icon: Copy, onSelect: () => toast.success('Copied') },
            { label: 'Save as CSV...', onSelect: () => toast.info('CSV') }
          ]}
        />
      </GalleryRow>
      <GalleryRow label="Kbd">
        <Kbd keys="Ctrl+Z" />
        <Kbd keys="Ctrl+Shift+Z" />
        <Kbd keys="Enter" />
      </GalleryRow>
    </GallerySection>
  )
}
