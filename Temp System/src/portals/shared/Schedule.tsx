import { CalendarPlus, MapPin } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import type { Derived } from '../../domain/derive'
import type { Participant, Session } from '../../domain/types'
import { cx } from '../../lib/cx'
import { fmtDay, fmtTime } from '../../lib/format'
import { Badge, PageHeader } from '../../ui/bits'
import { useIsland } from '../../ui/Island'
import { listItem, listParent } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { mySessions, myTeam } from '../participant/myTeam'
import { PageSkeleton, usePortal } from './usePortal'

const TYPE_LABEL = { opening: 'Opening', round: 'Round day', workshop: 'Workshop', finale: 'Finale' } as const

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const icsText = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')

/** Downloads a calendar file for one session. Works with Apple, Google and Outlook calendars. */
export function downloadIcs(d: Derived, s: Session) {
  const v = d.b.venues.find((x) => x.id === s.venueId)
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CoMax//Schedule//EN',
    'BEGIN:VEVENT',
    `UID:${s.id}@comax`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(s.startsAt)}`,
    `DTEND:${icsDate(s.endsAt)}`,
    `SUMMARY:${icsText(`${s.title}, ${d.b.competition.name}`)}`,
    `LOCATION:${icsText(`${v?.name ?? ''}, ${v?.city ?? ''}`)}`,
    'DESCRIPTION:Bring your digital ID for check in.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
  a.click()
  URL.revokeObjectURL(url)
}

/** Vertical schedule. Pass `mine` to mark the sessions that are for this person, and `onAdd` to offer calendar files. */
export function Timeline({ d, mine, onAdd, sessions }: { d: Derived; mine?: Set<string>; onAdd?: (s: Session) => void; sessions?: Session[] }) {
  const now = Date.now()
  return (
    <motion.ol className="timeline" variants={listParent} initial="initial" animate="enter">
      {(sessions ?? d.b.sessions).map((s) => {
        const state = now > +new Date(s.endsAt) ? 'past' : now >= +new Date(s.startsAt) ? 'now' : 'next'
        const v = d.b.venues.find((x) => x.id === s.venueId)
        const isMine = mine?.has(s.id)
        return (
          <motion.li key={s.id} className={cx('tl-item', mine && !isMine && 'is-other')} data-state={state} variants={listItem}>
            <span className="tl-dot" />
            <div className="tl-when">
              <strong>{fmtDay(s.startsAt)}</strong>
              <span className="tabular">
                {fmtTime(s.startsAt)} to {fmtTime(s.endsAt)}
              </span>
            </div>
            <div className="tl-card glass">
              <div className="row wrap" style={{ justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 15 }}>{s.title}</strong>
                <span className="row" style={{ gap: 6 }}>
                  {mine && isMine && state !== 'past' && (d.stage(s.stageId)?.finalistsOnly ? <Badge tone="amber">Finalists only</Badge> : <Badge tone="green">Your session</Badge>)}
                  {state === 'now' ? <Badge tone="maroon" live>Happening now</Badge> : <Badge>{TYPE_LABEL[s.sessionType]}</Badge>}
                </span>
              </div>
              <div className="row wrap" style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <span className="faint row" style={{ gap: 5, fontSize: 13 }}>
                  <MapPin size={13} /> {v?.name}, {v?.city}
                </span>
                {onAdd && state === 'next' && (!mine || isMine) && (
                  <button className="btn btn--ghost btn--sm tl-add" onClick={() => onAdd(s)}>
                    <CalendarPlus size={14} /> Add to calendar
                  </button>
                )}
              </div>
            </div>
          </motion.li>
        )
      })}
    </motion.ol>
  )
}

export function Schedule() {
  const { d, me } = usePortal()
  const island = useIsland()
  const [show, setShow] = useState<'mine' | 'all'>('mine')
  if (!d) return <PageSkeleton />
  const team = me.role === 'participant' ? myTeam(d, (me as Participant).id) : undefined
  const mine = team ? new Set(mySessions(d, team).map((s) => s.id)) : undefined
  const sessions = mine && show === 'mine' ? d.b.sessions.filter((s) => mine.has(s.id)) : d.b.sessions
  const add = (s: Session) => {
    downloadIcs(d, s)
    island.success('Calendar file ready', `Open it to add ${s.title} to your calendar.`)
  }
  return (
    <>
      <PageHeader
        eyebrow={d.b.competition.name}
        title="Schedule"
        actions={
          mine && (
            <Segmented
              label="Show"
              value={show}
              onChange={setShow}
              options={[
                { value: 'mine', label: 'My sessions', count: mine.size },
                { value: 'all', label: 'Everything', count: d.b.sessions.length },
              ]}
            />
          )
        }
      >
        {team ? `Sessions for ${team.name}. Round days in other cities are under Everything.` : 'Every session and round day, with where to be.'}
      </PageHeader>
      <Timeline key={show} d={d} mine={mine} onAdd={add} sessions={sessions} />
    </>
  )
}
