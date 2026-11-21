import { ArrowRight, BadgeCheck, CalendarDays, ChevronRight, Clock, ScanLine, ShieldAlert, ShieldCheck, UserRoundCog, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Coordinator } from '../../domain/types'
import { fmtDay, fmtTime, pct, relTime } from '../../lib/format'
import { Avatar, Badge, Bar, PageHeader, Section, TileIcon } from '../../ui/bits'
import { sessionsForInstitution } from '../participant/myTeam'
import { CatChip, StatTile } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function CoordinatorOverview() {
  const { d, me } = usePortal()
  if (!d) return <PageSkeleton />
  const c = me as Coordinator
  const { b } = d
  const inst = d.inst(c.institutionId)
  const teams = b.teams.filter((t) => t.institutionId === c.institutionId)
  const members = b.memberships.filter((m) => !m.leftOn && teams.some((t) => t.id === m.teamId))
  const people = members.map((m) => d.person(m.participantId)).filter((p) => !!p)
  const minors = people.filter((p) => p!.isMinor)
  const noConsent = minors.filter((p) => !p!.guardianConsent)
  const sessions = sessionsForInstitution(d, c.institutionId)
  const now = Date.now()
  const past = sessions.filter((s) => +new Date(s.startsAt) < now)
  const upcoming = sessions.filter((s) => +new Date(s.endsAt) > now).slice(0, 3)
  const today = sessions.find((s) => new Date(s.startsAt).toDateString() === new Date().toDateString() && +new Date(s.endsAt) > now)
  const attended = b.attendance.filter((a) => past.some((s) => s.id === a.sessionId) && people.some((p) => p!.id === a.participantId) && (a.status === 'present' || a.status === 'late')).length
  const expected = past.length * people.length
  const changes = b.memberChanges.filter((m) => m.status === 'pending')

  const todo = [
    today && { icon: <ScanLine />, color: 'var(--green)', text: `Check in for ${today.title} is open`, sub: `Starts ${fmtTime(today.startsAt)}`, to: '/c/attendance' },
    noConsent.length > 0 && { icon: <ShieldAlert />, color: 'var(--amber)', text: `${noConsent.length} participant${noConsent.length > 1 ? 's' : ''} need guardian consent`, sub: 'They cannot take part in rounds without it', to: '/c/teams' },
    changes.length > 0 && { icon: <UserRoundCog />, color: 'var(--blue)', text: `${changes.length} member change${changes.length > 1 ? 's are' : ' is'} waiting for an organizer`, sub: `Sent ${relTime(changes[0].requestedAt)}`, to: '/c/teams' },
  ].filter(Boolean) as { icon: React.ReactNode; color: string; text: string; sub: string; to: string }[]

  return (
    <>
      <PageHeader
        eyebrow={`Coordinator, ${inst?.name}`}
        title={`Welcome, ${c.firstName}`}
        actions={
          inst?.status === 'verified' ? (
            <Badge tone="green" icon={<BadgeCheck />}>
              Verified institution
            </Badge>
          ) : (
            <Badge tone="amber" icon={<Clock />}>
              Waiting for verification
            </Badge>
          )
        }
      >
        Keep your teams up to date, collect guardian consent, and check your students in on the day.
      </PageHeader>

      <div className="grid stats-grid">
        <StatTile label="Teams" value={teams.length} icon={<Users />} foot={teams.map((t) => t.name.replace(/^Team /, '')).join(', ')} />
        <StatTile label="Participants" value={people.length} icon={<Users />} color="var(--blue)" foot={`${minors.length} under 18`} />
        <StatTile
          label="Guardian consent"
          value={minors.length - noConsent.length}
          suffix={<span className="faint">/ {minors.length}</span>}
          icon={noConsent.length ? <ShieldAlert /> : <ShieldCheck />}
          color={noConsent.length ? 'var(--amber)' : 'var(--green)'}
          extra={<Bar value={minors.length - noConsent.length} max={Math.max(minors.length, 1)} color={noConsent.length ? 'var(--amber)' : 'var(--green)'} />}
          foot={noConsent.length ? `${noConsent.length} still to collect` : 'Everyone is covered'}
        />
        <StatTile
          label="Attendance"
          value={pct(attended, expected)}
          suffix={<span className="faint">%</span>}
          icon={<ScanLine />}
          color="var(--green)"
          extra={<Bar value={attended} max={Math.max(expected, 1)} color="linear-gradient(90deg, #4cc982, var(--green))" />}
          foot={`Across ${past.length} past session${past.length === 1 ? '' : 's'}`}
        />
      </div>

      <div className="split" style={{ marginTop: 16 }}>
        <div className="stack" style={{ gap: 16 }}>
          <Section className="glass card">
            <div className="card-head">
              <div>
                <h3>To do</h3>
                <p>{todo.length ? 'Things that need you.' : 'Nothing needs you right now.'}</p>
              </div>
            </div>
            {todo.length > 0 && (
              <div className="list">
                {todo.map((x) => (
                  <Link key={x.text} to={x.to} className="list-row">
                    <TileIcon color={x.color}>{x.icon}</TileIcon>
                    <div className="grow">
                      <div className="title">{x.text}</div>
                      <div className="sub">{x.sub}</div>
                    </div>
                    <ChevronRight size={16} className="faint" />
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section className="glass card">
            <div className="card-head">
              <h3>Your teams</h3>
              <Link to="/c/teams" className="btn btn--ghost btn--sm">
                Manage <ArrowRight size={14} />
              </Link>
            </div>
            <div className="list">
              {teams.map((t) => {
                const ms = d.members(t.id)
                const missing = ms.filter((m) => m.isMinor && !m.guardianConsent).length
                const waiting = changes.some((m) => m.teamId === t.id)
                return (
                  <Link key={t.id} to={`/c/teams?team=${t.id}`} className="list-row">
                    <Avatar name={t.name} size={38} />
                    <div className="grow">
                      <div className="title">{t.name}</div>
                      <div className="sub">{ms.map((m) => m.firstName).join(', ')}</div>
                    </div>
                    {missing > 0 && <Badge tone="amber">{missing} consent</Badge>}
                    {waiting && <Badge tone="blue">Change waiting</Badge>}
                    <CatChip cat={d.cat(t.allocatedCategoryId)} />
                  </Link>
                )
              })}
            </div>
          </Section>
        </div>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Coming up</h3>
              <p>Sessions for {inst?.city} teams.</p>
            </div>
            <CalendarDays size={18} className="faint" />
          </div>
          <div className="list">
            {upcoming.map((s) => {
              const live = now >= +new Date(s.startsAt)
              const v = b.venues.find((x) => x.id === s.venueId)
              return (
                <div key={s.id} className="list-row">
                  <div className="date-chip">
                    <small>{new Date(s.startsAt).toLocaleDateString('en-GB', { month: 'short' })}</small>
                    <strong>{new Date(s.startsAt).getDate()}</strong>
                  </div>
                  <div className="grow">
                    <div className="title">{s.title}</div>
                    <div className="sub">
                      {fmtDay(s.startsAt)}, {fmtTime(s.startsAt)}. {v?.name}
                    </div>
                  </div>
                  {live && (
                    <Badge tone="maroon" live>
                      Now
                    </Badge>
                  )}
                </div>
              )
            })}
            {!upcoming.length && <p className="muted">No more sessions. Thank you for taking part.</p>}
          </div>
          <Link to="/c/attendance" className="btn btn--primary" style={{ marginTop: 12, width: '100%' }}>
            <ScanLine size={16} /> Check in participants
          </Link>
        </Section>
      </div>
    </>
  )
}
