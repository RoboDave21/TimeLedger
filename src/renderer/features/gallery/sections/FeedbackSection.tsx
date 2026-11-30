import { CircleCheck, Clock, Inbox, Scale, TreePalm } from 'lucide-react'
import { undo } from '@renderer/data'
import { HoursValue } from '@renderer/common'
import { Badge, Banner, Button, EmptyState, Spinner, StatTile, toast } from '@renderer/ui'
import { GalleryRow, GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

/** The colours of the kinds of a day (tokens --color-kind-*; the timesheet uses them). */
const KINDS = [
  ['work', 'Training'],
  ['homeoffice', 'Home office'],
  ['businessTrip', 'Business trip'],
  ['vacation', 'Vacation'],
  ['flextime', 'Flextime off'],
  ['shortTime', 'Short-time work'],
  ['health', 'Sick'],
  ['other', 'Other absence']
] as const

/** Badges, the kinds of a day, banners, toasts, spinner, KPI tiles, empty state. */
export function FeedbackSection() {
  return (
    <GallerySection
      id="feedback"
      title="Status and feedback"
      description="Tones have fixed meanings: warning = to assign, danger = over/invalid, success = done/booked, info = hints, vacation = leaf green, flextime = violet."
    >
      <GalleryRow label="Badge">
        <Badge>Neutral</Badge>
        <Badge tone="accent">Accent</Badge>
        <Badge tone="success" icon={CircleCheck}>
          Booked
        </Badge>
        <Badge tone="warning">To assign</Badge>
        <Badge tone="danger">Over</Badge>
        <Badge tone="vacation">Vacation</Badge>
        <Badge tone="flextime">Flextime</Badge>
      </GalleryRow>
      <GalleryRow label="Kinds of a day">
        {KINDS.map(([kind, label]) => (
          <span key={kind} className={styles.kindSwatch} data-kind={kind}>
            <span className={styles.kindDot} />
            {label}
          </span>
        ))}
      </GalleryRow>
      <GalleryRow label="Badge solid">
        <Badge solid>3</Badge>
        <Badge solid tone="accent">
          12
        </Badge>
        <Badge solid tone="warning">
          2
        </Badge>
        <Badge solid tone="danger">
          1
        </Badge>
        <Badge solid tone="success">
          OK
        </Badge>
      </GalleryRow>
      <Banner tone="info" title="Tip">
        Paste clock times from the time system with Ctrl+V on the Import screen.
      </Banner>
      <Banner tone="warning" action={<Button size="sm">Show days</Button>}>
        12.50 h of October are not assigned to a project yet.
      </Banner>
      <Banner tone="danger" title="Some data files could not be read" onDismiss={() => undefined}>
        projects.json was replaced by defaults.
      </Banner>
      <Banner tone="success">October 2026 is booked completely.</Banner>
      <GalleryRow label="Toasts">
        <Button size="sm" onClick={() => toast.success('Copied 12 lines for SAP')}>
          Success
        </Button>
        <Button size="sm" onClick={() => toast.error('Could not write projects.json')}>
          Error
        </Button>
        <Button
          size="sm"
          onClick={() =>
            toast.info('Project archived', { action: { label: 'Undo', onClick: () => undo() } })
          }
        >
          Info with action
        </Button>
      </GalleryRow>
      <GalleryRow label="Spinner">
        <Spinner size="sm" />
        <Spinner />
        <Spinner size="lg" label="Loading" />
      </GalleryRow>
      <div className={styles.grid4}>
        <StatTile
          label="Worked this month"
          icon={Clock}
          value={<HoursValue hc={12850} />}
          sub="of 130.00 h target"
        />
        <StatTile
          label="Flextime"
          icon={Scale}
          tone="success"
          value={<HoursValue hc={1425} showPlus />}
          sub="+2.50 h this month"
        />
        <StatTile
          label="Vacation left"
          icon={TreePalm}
          tone="vacation"
          value={<HoursValue hc={9625} />}
          sub="about 12.5 days"
        />
        <StatTile
          label="To assign"
          tone="warning"
          value={<HoursValue hc={1250} />}
          sub="on 3 days"
        />
      </div>
      <EmptyState
        size="sm"
        icon={Inbox}
        title="No bookings yet"
        text="Mark a period as entered in SAP and it shows up here."
        action={<Button size="sm">Open booking</Button>}
      />
    </GallerySection>
  )
}
