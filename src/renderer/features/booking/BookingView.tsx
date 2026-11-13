import { Receipt } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 5 builds the Booking screen. Replace this file. */
export function BookingView() {
  const t = useT()
  return (
    <EmptyState
      icon={Receipt}
      title={t('shell.views.booking')}
      text={t('shell.placeholders.booking')}
    />
  )
}
