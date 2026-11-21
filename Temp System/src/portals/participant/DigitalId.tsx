import { CircleCheck, Clock, Maximize2, Sun } from 'lucide-react'
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Participant } from '../../domain/types'
import { fmtDay, fmtTime } from '../../lib/format'
import { Badge, Empty, Monogram, PageHeader, QR, Section } from '../../ui/bits'
import { idCode, qrPayload } from '../shared/AttendanceBoard'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { myTeam } from './myTeam'

/** A wallet style pass. Tilts with the pointer and catches the light. */
export function DigitalId() {
  const { d, me } = usePortal()
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rx = useSpring(useTransform(my, [0, 1], [8, -8]), { stiffness: 200, damping: 20 })
  const ry = useSpring(useTransform(mx, [0, 1], [-10, 10]), { stiffness: 200, damping: 20 })
  const gx = useTransform(mx, (v) => `${v * 100}%`)
  const gy = useTransform(my, (v) => `${v * 100}%`)
  const shine = useMotionTemplate`radial-gradient(500px circle at ${gx} ${gy}, rgba(255,255,255,0.28), transparent 45%)`
  const [big, setBig] = useState(false)
  if (!d) return <PageSkeleton />
  const p = me as Participant
  const team = myTeam(d, p.id)
  if (!team) return <Empty icon={<Clock />} title="No digital ID yet">You get one when you join a team.</Empty>
  const { b } = d
  const mine = b.attendance.filter((a) => a.participantId === p.id)
  const checkedIn = mine.filter((a) => a.status === 'present' || a.status === 'late').length

  return (
    <>
      <PageHeader eyebrow="Show this at check in" title="Digital ID">
        Organizers and your coordinator scan it at every session and round day. Turn your screen brightness up.
      </PageHeader>
      <div className="id-layout">
        <div className="pass-stage" style={{ perspective: 1200 }}>
          <motion.div
            className="pass"
            style={{ rotateX: rx, rotateY: ry }}
            initial={{ opacity: 0, y: 40, rotateX: 25, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              mx.set((e.clientX - r.left) / r.width)
              my.set((e.clientY - r.top) / r.height)
            }}
            onPointerLeave={() => {
              mx.set(0.5)
              my.set(0.5)
            }}
          >
            <motion.div className="pass-shine" style={{ background: shine }} />
            <div className="pass-head">
              <span className="row" style={{ gap: 8 }}>
                <Monogram size={26} tone="silver" />
                <strong>CoMax</strong>
              </span>
              <span className="pass-event">{b.competition.name}</span>
            </div>
            <div className="pass-body">
              <div>
                <small>Participant</small>
                <strong className="pass-name">
                  {p.firstName} {p.lastName}
                </strong>
              </div>
              <div className="pass-fields">
                <div>
                  <small>Team</small>
                  <span>{team.name}</span>
                </div>
                <div>
                  <small>Category</small>
                  <span>{d.cat(team.allocatedCategoryId)?.name ?? 'To be allocated'}</span>
                </div>
                <div>
                  <small>Institution</small>
                  <span>{d.inst(p.institutionId)?.name}</span>
                </div>
              </div>
            </div>
            <motion.button layoutId="id-qr" className="pass-qr" onClick={() => setBig(true)} aria-label="Show the QR code full screen" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
              <QR value={qrPayload(p.id)} size={168} />
              <span className="mono">{idCode(p.id)}</span>
              <span className="pass-qr-hint">
                <Maximize2 size={12} /> Tap to enlarge
              </span>
            </motion.button>
          </motion.div>
        </div>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Your attendance</h3>
              <p>{checkedIn ? `Checked in ${checkedIn} time${checkedIn > 1 ? 's' : ''} so far.` : 'No check ins yet.'} Each one is recorded against your ID.</p>
            </div>
          </div>
          <div className="list">
            {b.sessions.map((s) => {
              const a = mine.find((x) => x.sessionId === s.id)
              const past = new Date(s.startsAt).getTime() < Date.now()
              return (
                <div key={s.id} className="list-row">
                  <div className="grow">
                    <div className="title">{s.title}</div>
                    <div className="sub">
                      {fmtDay(s.startsAt)}, {fmtTime(s.startsAt)}
                    </div>
                  </div>
                  {a ? (
                    <Badge tone={a.status === 'present' ? 'green' : a.status === 'late' ? 'amber' : a.status === 'excused' ? 'blue' : 'red'} icon={a.status === 'present' ? <CircleCheck /> : undefined}>
                      {a.status[0].toUpperCase() + a.status.slice(1)}
                    </Badge>
                  ) : past ? (
                    <Badge>Not recorded</Badge>
                  ) : (
                    <Badge tone="blue">Upcoming</Badge>
                  )}
                </div>
              )
            })}
          </div>
        </Section>
      </div>
      <ScanMode open={big} onClose={() => setBig(false)} name={`${p.firstName} ${p.lastName}`} team={team.name} id={p.id} />
    </>
  )
}

/**
 * Full screen scan mode: a bright white sheet with a large code, made for a scanner at the door.
 * Keeps the screen awake while it is open, where the browser allows it.
 */
function ScanMode({ open, onClose, name, team, id }: { open: boolean; onClose: () => void; name: string; team: string; id: string }) {
  useEffect(() => {
    if (!open) return
    let lock: { release: () => Promise<void> } | undefined
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => {
      lock?.release().catch(() => {})
      window.removeEventListener('keydown', key)
    }
  }, [open, onClose])
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="scan-mode" role="dialog" aria-modal="true" aria-label="Digital ID, full screen" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div layoutId="id-qr" className="scan-plate" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
            <QR value={qrPayload(id)} size={Math.min(window.innerWidth - 96, 420)} />
          </motion.div>
          <motion.div className="scan-meta" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <strong>{name}</strong>
            <span>{team}</span>
            <span className="mono">{idCode(id)}</span>
            <small>
              <Sun size={13} /> Turn your brightness up. Tap anywhere to close.
            </small>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
