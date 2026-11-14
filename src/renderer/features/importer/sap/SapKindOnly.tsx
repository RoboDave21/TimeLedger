/**
 * Days of a period that differ from SAP only in the kind of an interval
 * (office / home office, same times and credited time): one quiet line with
 * the count and "Take kinds from SAP" (one undo step, only the kinds change),
 * and a disclosure that lists the days (date opens the day). Once taken over,
 * the line shows "Agrees now"; undo brings the button back.
 */
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Badge, Button, Tooltip, cx } from '@renderer/ui'
import { rowDiffs, type SapPeriodModel } from '../logic/sapModel'
import { kindOnlyText } from '../logic/sapText'
import { useSapCommands } from '../useSapCommands'
import sap from './Sap.module.css'
import styles from './SapKindOnly.module.css'

type Props = Pick<SapPeriodModel, 'kindOnly' | 'officeHomeOnly' | 'takeKinds'>

export function SapKindOnly({ kindOnly, officeHomeOnly, takeKinds }: Props) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const commands = useSapCommands()
  const [open, setOpen] = useState(false)
  const count = kindOnly.length
  const title = officeHomeOnly
    ? count === 1
      ? t('sapCheck.kindOnly.titleOfficeHomeOne')
      : t('sapCheck.kindOnly.titleOfficeHome', { count })
    : count === 1
      ? t('sapCheck.kindOnly.titleOne')
      : t('sapCheck.kindOnly.title', { count })

  return (
    <section className={styles.group}>
      <div className={styles.head}>
        <p className={styles.title}>{title}</p>
        {takeKinds.length > 0 ? (
          <Tooltip content={t('sapCheck.kindOnly.takeTip')}>
            <Button size="sm" variant="secondary" onClick={() => commands.takeKinds(takeKinds)}>
              {t('sapCheck.kindOnly.take')}
            </Button>
          </Tooltip>
        ) : (
          <Badge tone="success">{t('sapCheck.agreesNow')}</Badge>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        className={styles.toggle}
        onClick={() => setOpen(!open)}
      >
        {open ? t('sapCheck.kindOnly.hide') : t('sapCheck.kindOnly.show')}
      </Button>
      {open && (
        <ul className={styles.list}>
          {kindOnly.map((row) => (
            <li key={row.day.date} className={cx(styles.item, row.fixed && styles.fixed)}>
              <Tooltip content={t('sapCheck.openDay', { day: fmt.dateLong(row.day.date) })}>
                <Button
                  variant="ghost"
                  size="sm"
                  className={sap.dayLink}
                  onClick={() => commands.openDay(row.day.date)}
                >
                  {fmt.dateShort(row.day.date)}
                </Button>
              </Tooltip>
              <span className={styles.text}>{kindOnlyText(lang, rowDiffs(row))}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
