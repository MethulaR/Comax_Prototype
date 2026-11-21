import { Camera, CameraOff, Clock, MapPin, ScanLine, Search } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import type { AttendanceStatus, ID } from '../../domain/types'
import { cx } from '../../lib/cx'
import { fmtDay, fmtTime, fullName, pct } from '../../lib/format'
import { Avatar, Badge, Empty, Ring, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { sessionsForInstitution } from '../participant/myTeam'
import { spring } from '../../ui/motion'

const STATUSES: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'absent', label: 'Absent' },
  { value: 'excused', label: 'Excused' },
]

/** What a digital ID's QR code carries. */
export const qrPayload = (participantId: ID) => `comax:participant:${participantId}`
/** Short code printed under the QR, for typing in by hand. */
export const idCode = (participantId: ID) => `CMX ${participantId.replace(/^per-/, '').toUpperCase()}`
/** Accepts the QR payload, the printed code or the raw id. */
const parsePayload = (raw: string) => {
  const s = raw.trim().replace(/^comax:participant:/, '').replace(/^cmx\s*/i, '').toLowerCase()
  return s.startsWith('per-') ? s : `per-${s}`
}

export function AttendanceBoard({ d, institutionId }: { d: Derived; institutionId?: ID }) {
  const { b } = d
  const island = useIsland()
  // Coordinators only see the sessions their teams go to.
  const sessions = institutionId ? sessionsForInstitution(d, institutionId) : b.sessions
  // Today's session first (even after it ends, so it can still be corrected), else the next one.
  const today = sessions.find((s) => new Date(s.startsAt).toDateString() === new Date().toDateString())
  const next = sessions.find((s) => new Date(s.endsAt).getTime() > Date.now())
  const [sessionId, setSessionId] = useState((today ?? next ?? sessions[sessions.length - 1])?.id)
  const [code, setCode] = useState('')
  const [q, setQ] = useState('')
  const [lastScan, setLastScan] = useState<ID | null>(null)
  const session = sessions.find((s) => s.id === sessionId)
  const stage = d.stage(session?.stageId)
  const notYet = !!session && Date.now() < new Date(session.startsAt).getTime() - 2 * 3600000
  const [marking, setMarking] = useState<ID | null>(null)

  const roster = useMemo(() => {
    const finalistTeams = stage?.finalistsOnly ? new Set(d.standings.filter((s) => s.isFinalist).map((s) => s.teamId)) : null
    // A round run in several cities expects only the teams from that city on each day.
    const city = b.venues.find((v) => v.id === session?.venueId)?.city
    const multiCity = !!session?.stageId && new Set(b.sessions.filter((x) => x.stageId === session.stageId).map((x) => b.venues.find((v) => v.id === x.venueId)?.city)).size > 1
    const cityTeams = multiCity && b.teams.some((t) => d.inst(t.institutionId)?.city === city) ? new Set(b.teams.filter((t) => d.inst(t.institutionId)?.city === city).map((t) => t.id)) : null
    return b.memberships
      .filter((m) => !m.leftOn && (!finalistTeams || finalistTeams.has(m.teamId)) && (!cityTeams || cityTeams.has(m.teamId)))
      .map((m) => ({ m, p: d.person(m.participantId)!, team: d.team(m.teamId)! }))
      .filter((r) => r.p && (!institutionId || r.p.institutionId === institutionId))
      .sort((x, y) => x.team.name.localeCompare(y.team.name) || Number(y.m.isLead) - Number(x.m.isLead))
  }, [b.memberships, b.sessions, b.teams, b.venues, d, stage, institutionId, session])

  const rec = (pid: ID) => b.attendance.find((a) => a.sessionId === sessionId && a.participantId === pid)
  const here = roster.filter((r) => ['present', 'late'].includes(rec(r.p.id)?.status ?? '')).length
  const shown = roster.filter((r) => !q || `${fullName(r.p)} ${r.team.name}`.toLowerCase().includes(q.toLowerCase()))
  const groups = [...shown.reduce((m, r) => m.set(r.team.id, [...(m.get(r.team.id) ?? []), r]), new Map<ID, typeof shown>()).entries()]

  const checkIn = async (raw: string, method: 'qr' | 'manual') => {
    if (notYet) {
      island.info('Check in is not open yet', 'It opens on the day of the session.')
      return
    }
    const pid = parsePayload(raw)
    const r = roster.find((x) => x.p.id === pid)
    if (!r) {
      island.error('Not on this session’s list', 'Check the ID, or the participant may not be in this session.')
      return
    }
    const late = session && Date.now() > new Date(session.startsAt).getTime() + 30 * 60000
    const ok = await island.run(data.recordAttendance(sessionId!, pid, method, late ? 'late' : 'present'), `${r.p.firstName} checked in`, `${r.team.name}${late ? ', marked late' : ''}`)
    if (ok !== undefined) setLastScan(pid)
    setCode('')
  }

  return (
    <div className="attendance-layout">
      <Section className="glass card session-list">
        <div className="eyebrow" style={{ padding: '0 8px 8px' }}>
          Sessions
        </div>
        {sessions.map((s) => {
          const live = Date.now() >= +new Date(s.startsAt) && Date.now() <= +new Date(s.endsAt)
          return (
            <button key={s.id} className={cx('stage-pick', s.id === sessionId && 'is-on')} onClick={() => setSessionId(s.id)}>
              {s.id === sessionId && <motion.span layoutId="ses-pick" className="stage-pick-bg" transition={spring.pill} />}
              <span className="grow">
                <strong>{s.title}</strong>
                <small>
                  {fmtDay(s.startsAt)}, {fmtTime(s.startsAt)}
                </small>
              </span>
              {live && <Badge tone="maroon" live>Now</Badge>}
            </button>
          )
        })}
      </Section>

      <div className="stack" style={{ gap: 16 }}>
        <Section className="glass card">
          <div className="row wrap" style={{ gap: 20 }}>
            <Ring value={here} max={Math.max(roster.length, 1)} size={84} stroke={8}>
              <span style={{ fontSize: 16 }}>{pct(here, roster.length)}%</span>
            </Ring>
            <div style={{ flex: 1, minWidth: 200 }}>
              <h3 style={{ fontSize: 20 }}>{session?.title}</h3>
              <p className="muted row" style={{ gap: 6, marginTop: 4 }}>
                <MapPin size={14} /> {b.venues.find((v) => v.id === session?.venueId)?.name}, {b.venues.find((v) => v.id === session?.venueId)?.city}. {session && `${fmtTime(session.startsAt)} to ${fmtTime(session.endsAt)}`}
              </p>
              <p className="tabular" style={{ marginTop: 8 }}>
                <strong>{here}</strong> of {roster.length} checked in
                {stage?.finalistsOnly ? ', finalists only' : ''}
              </p>
            </div>
          </div>
          <div className="divider" style={{ margin: '18px 0' }} />
          <Scanner onCode={(c) => checkIn(c, 'qr')} />
          <form
            className="row"
            style={{ marginTop: 12 }}
            onSubmit={(e) => {
              e.preventDefault()
              if (code.trim()) checkIn(code, 'manual')
            }}
          >
            <label className="input-wrap" style={{ flex: 1 }}>
              <ScanLine />
              <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Scan with a reader, or type an ID" aria-label="Participant ID" />
            </label>
            <Button type="submit" variant="primary" disabled={!code.trim()}>
              Check in
            </Button>
          </form>
        </Section>

        <Section className="glass card">
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 15.5 }}>Roster</h3>
            <label className="input-wrap">
              <Search />
              <input className="input" placeholder="Search people or teams" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          {notYet && (
            <div className="callout" style={{ marginBottom: 10 }}>
              <Clock size={16} />
              <span>Check in opens on the day. You can mark someone as excused ahead of time.</span>
            </div>
          )}
          {!groups.length && (
            <Empty icon={<ScanLine />} title={q ? 'Nobody matches' : stage?.finalistsOnly ? 'No finalists to show yet' : 'Nobody expected at this session'}>
              {q ? 'Try another name or team.' : stage?.finalistsOnly ? 'Finalists are named once the qualifying rounds are released.' : 'None of the participants you look after are due here.'}
            </Empty>
          )}
          <div className="list">
            {groups.slice(0, 30).map(([teamId, rows]) => {
              const missing = rows.filter((r) => !['present', 'late'].includes(rec(r.p.id)?.status ?? ''))
              return (
                <div key={teamId} className="roster-group">
                  <div className="roster-head">
                    <Avatar name={rows[0].team.name} size={24} />
                    <strong>{rows[0].team.name}</strong>
                    <span className="faint tabular">
                      {rows.length - missing.length}/{rows.length} here
                    </span>
                    <span className="spacer" />
                    {!notYet && missing.length > 0 && (
                      <Button
                        size="sm"
                        variant="soft"
                        loading={marking === teamId}
                        onClick={async () => {
                          setMarking(teamId)
                          await island.run(
                            Promise.all(missing.map((r) => data.recordAttendance(sessionId!, r.p.id, 'manual', 'present'))),
                            `${rows[0].team.name} checked in`,
                            `${missing.length} marked present`,
                          )
                          setMarking(null)
                        }}
                      >
                        Mark team present
                      </Button>
                    )}
                  </div>
                  {rows.map((r) => {
                    const a = rec(r.p.id)
                    return (
                      <motion.div key={r.p.id} className={cx('list-row', lastScan === r.p.id && 'flash')} layout="position">
                        <Avatar person={r.p} size={32} />
                        <div className="grow">
                          <div className="title">
                            {fullName(r.p)} {r.p.isMinor && !r.p.guardianConsent && <Badge tone="amber">No consent</Badge>}
                          </div>
                          <div className="sub">{a ? `${a.method === 'qr' ? 'Scanned' : 'Marked by hand'} at ${fmtTime(a.recordedAt)}` : notYet ? 'Not open yet' : 'Not checked in'}</div>
                        </div>
                        <div className="status-pills" role="group" aria-label={`Attendance for ${fullName(r.p)}`}>
                          {STATUSES.map((st) => (
                            <button
                              key={st.value}
                              className={cx('status-pill', a?.status === st.value && 'is-on')}
                              data-status={st.value}
                              disabled={notYet && st.value !== 'excused'}
                              onClick={() => island.run(data.recordAttendance(sessionId!, r.p.id, 'manual', st.value), `${r.p.firstName}: ${st.label.toLowerCase()}`)}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )
            })}
          </div>
          {groups.length > 30 && <p className="faint" style={{ fontSize: 13, marginTop: 8 }}>Showing 30 of {groups.length} teams. Search to narrow it down.</p>}
        </Section>
      </div>
    </div>
  )
}

interface Detector {
  detect(src: CanvasImageSource): Promise<{ rawValue: string }[]>
}

/** Live camera scanning where the browser has a barcode detector (Chrome, Edge, Android). */
function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window
  const [on, setOn] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const cb = useRef(onCode)
  cb.current = onCode

  useEffect(() => {
    if (!on) return
    let stream: MediaStream | undefined
    let raf = 0
    let last = ''
    let lastAt = 0
    const Det = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector
    const det = new Det({ formats: ['qr_code'] })
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s
        if (video.current) {
          video.current.srcObject = s
          video.current.play()
        }
        const tick = async () => {
          if (video.current && video.current.readyState >= 2) {
            const codes = await det.detect(video.current).catch(() => [])
            const c = codes[0]?.rawValue
            if (c && (c !== last || Date.now() - lastAt > 4000)) {
              last = c
              lastAt = Date.now()
              cb.current(c)
            }
          }
          raf = requestAnimationFrame(tick)
        }
        tick()
      })
      .catch(() => setOn(false))
    return () => {
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [on])

  if (!supported) return <p className="faint" style={{ fontSize: 13 }}>Camera scanning works in Chrome and Edge. A USB QR reader works anywhere: it types the ID into the box below.</p>
  return (
    <div>
      <Button variant={on ? 'glass' : 'soft'} icon={on ? <CameraOff /> : <Camera />} onClick={() => setOn((x) => !x)}>
        {on ? 'Stop camera' : 'Scan with camera'}
      </Button>
      <AnimatePresence>
        {on && (
          <motion.div className="scanner" initial={{ height: 0, opacity: 0 }} animate={{ height: 260, opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring.sheet}>
            <video ref={video} muted playsInline />
            <span className="scanner-frame" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
