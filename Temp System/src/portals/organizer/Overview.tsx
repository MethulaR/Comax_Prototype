import { ArrowUpRight, Building2, CalendarClock, ChevronRight, FlaskConical, GitCompareArrows, Layers, Megaphone, ScanLine, ShieldAlert, UserRoundCog, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { data } from '../../data'
import { useQuery } from '../../data/hooks'
import { fmtDate, fmtDateYear, fullName, pct, relTime } from '../../lib/format'
import { Avatar, Badge, Bar, PageHeader, Ring, Section, TileIcon } from '../../ui/bits'
import { CatChip, Leaderboard, SplitBar, StatTile } from '../shared/common'

const ACTIVITY_ICON: Record<string, React.ReactNode> = {
  stage: <Layers />,
  mark_correction: <GitCompareArrows />,
  member_change: <UserRoundCog />,
  institution: <Building2 />,
  attendance: <ScanLine />,
  announcement: <Megaphone />,
  similarity_flag: <FlaskConical />,
  team: <Users />,
}
import { PageSkeleton, usePortal } from '../shared/usePortal'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function Overview() {
  const { d, me } = usePortal()
  const audit = useQuery(d ? `audit:${d.b.competition.id}` : null, () => data.audit(d!.b.competition.id))
  if (!d) return <PageSkeleton />
  const { b } = d
  const comp = b.competition
  const open = b.stages.find((s) => d.stageState(s) === 'open')
  const today = b.sessions.filter((s) => new Date(s.startsAt).toDateString() === new Date().toDateString())
  const checkedIn = new Set(b.attendance.filter((a) => today.some((s) => s.id === a.sessionId) && (a.status === 'present' || a.status === 'late')).map((a) => a.participantId)).size
  const activeMembers = b.memberships.filter((m) => !m.leftOn).length
  const verifiedInst = b.institutions.filter((i) => i.status === 'verified').length
  const pendingInst = b.institutions.filter((i) => i.status === 'pending').length
  const people = [...b.organizers, ...b.judges, ...b.coordinators]

  const openAssign = open ? b.assignments.filter((a) => a.stageId === open.id) : []
  const openDone = openAssign.filter((a) => {
    const s = d.evalFor(a.id)?.status
    return s === 'submitted' || s === 'locked'
  }).length

  const attention = [
    { n: b.institutions.filter((i) => i.status === 'pending').length, label: 'institutions waiting for verification', to: '/o/registrations', icon: <Building2 />, color: 'var(--blue)' },
    { n: b.corrections.filter((c) => c.status === 'pending').length, label: 'mark corrections to approve', to: '/o/judging?tab=corrections', icon: <GitCompareArrows />, color: 'var(--accent)' },
    { n: b.memberChanges.filter((c) => c.status === 'pending').length, label: 'team member changes', to: '/o/teams?tab=changes', icon: <UserRoundCog />, color: 'var(--amber)' },
    { n: b.flags.filter((f) => f.status === 'open').length, label: 'code similarity flags', to: '/o/judging?tab=flags', icon: <FlaskConical />, color: 'var(--red)' },
    { n: b.participants.filter((p) => p.isMinor && !p.guardianConsent && b.memberships.some((m) => m.participantId === p.id && !m.leftOn)).length, label: 'participants missing guardian consent', to: '/o/registrations?tab=consent', icon: <ShieldAlert />, color: 'var(--amber)' },
  ].filter((x) => x.n > 0)

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${me.firstName}. Edition ${comp.edition}, ${fmtDateYear(comp.startDate)} to ${fmtDateYear(comp.endDate)}`}
        title={<span className="metal">{comp.name}</span>}
        actions={
          <>
            <a className="btn btn--glass" href={`/e/${comp.slug}`} target="_blank" rel="noreferrer">
              Public page <ArrowUpRight size={16} />
            </a>
            <Link className="btn btn--primary" to="/o/results">
              Results and release
            </Link>
          </>
        }
      >
        {open ? `${open.name} is open until ${fmtDate(open.closesAt)}. ${openDone} of ${openAssign.length} evaluations are in.` : comp.tagline}
      </PageHeader>

      <div className="grid stats-grid">
        <StatTile
          label="Teams"
          value={b.teams.length}
          icon={<Users />}
          foot={`${activeMembers} participants across ${b.categories.length} categories`}
          extra={<SplitBar parts={b.categories.map((c) => ({ label: c.name, value: b.teams.filter((t) => t.allocatedCategoryId === c.id).length, color: `hsl(${c.hue} 58% 52%)` }))} />}
        />
        <StatTile
          label="Institutions"
          value={verifiedInst}
          icon={<Building2 />}
          color="var(--blue)"
          suffix={<span className="faint">verified</span>}
          extra={<SplitBar parts={[{ label: 'Verified', value: verifiedInst, color: 'var(--blue)' }, { label: 'Waiting', value: pendingInst, color: 'var(--amber)' }]} />}
          foot={pendingInst ? <Link to="/o/registrations" className="stat-link">{pendingInst} waiting for you <ChevronRight size={13} /></Link> : 'None waiting'}
        />
        <StatTile
          label="Stages"
          value={b.stages.length}
          icon={<Layers />}
          color="var(--amber)"
          extra={
            <div className="stage-dots" aria-hidden="true">
              {b.stages.map((s) => (
                <i key={s.id} data-state={s.releaseStatus === 'released' ? 'released' : d.stageState(s)} title={s.name} />
              ))}
            </div>
          }
          foot={`${b.stages.filter((s) => s.releaseStatus === 'released').length} released${open ? `, ${open.name.toLowerCase()} live` : ''}`}
        />
        <StatTile
          label="Checked in today"
          value={checkedIn}
          icon={<ScanLine />}
          color="var(--green)"
          suffix={today.length ? <span className="faint">/ {activeMembers}</span> : undefined}
          extra={today.length ? <Bar value={checkedIn} max={activeMembers} color="linear-gradient(90deg, #4cc982, var(--green))" /> : undefined}
          foot={today.length ? `${pct(checkedIn, activeMembers)}% of participants, ${today.length} session${today.length > 1 ? 's' : ''} today` : 'No session today'}
        />
      </div>

      <Section className="glass card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h3>Competition journey</h3>
            <p>Every stage, its window and how judging is going.</p>
          </div>
          <Link to="/o/stages" className="btn btn--ghost btn--sm">
            Edit stages <ChevronRight size={15} />
          </Link>
        </div>
        <div className="stage-track" style={{ ['--n' as string]: b.stages.length }}>
          {b.stages.map((s, i) => {
            const st = d.stageState(s)
            const as = b.assignments.filter((a) => a.stageId === s.id)
            const done = as.filter((a) => ['submitted', 'locked'].includes(d.evalFor(a.id)?.status ?? '')).length
            const subs = new Set(b.submissions.filter((x) => x.stageId === s.id).map((x) => x.teamId)).size
            return (
              <motion.div key={s.id} className="stage-node" data-state={st} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07, type: 'spring', stiffness: 300, damping: 30 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="eyebrow">Stage {s.order}</span>
                  {st === 'open' ? <Badge tone="maroon" live>Live</Badge> : st === 'upcoming' ? <Badge tone="blue">Upcoming</Badge> : s.releaseStatus === 'released' ? <Badge tone="green">Released</Badge> : <Badge>Closed</Badge>}
                </div>
                <h4>{s.name}</h4>
                <small>
                  {s.kind === 'coding' ? 'Coding' : 'Judged'}, out of {s.maxTotal}
                  {s.finalistsOnly ? ', finalists only' : ''}
                </small>
                <Bar value={s.kind === 'coding' ? subs : done} max={s.kind === 'coding' ? b.teams.length : Math.max(as.length, 1)} />
                <small className="tabular">{s.kind === 'coding' ? `${subs} of ${b.teams.length} teams submitted` : as.length ? `${done} of ${as.length} evaluations in` : 'No judges assigned yet'}</small>
              </motion.div>
            )
          })}
        </div>
      </Section>

      <div className="split" style={{ marginTop: 16 }}>
        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Registrations by category</h3>
              <p>Allocated teams against each category cap.</p>
            </div>
            <Link to="/o/teams?tab=allocation" className="btn btn--ghost btn--sm">
              Allocation <ChevronRight size={15} />
            </Link>
          </div>
          <div className="hbars">
            {b.categories.map((c, i) => {
              const n = b.teams.filter((t) => t.allocatedCategoryId === c.id).length
              const max = Math.max(...b.categories.map((x) => x.cap), 1)
              return (
                <div key={c.id} className="hbar-row">
                  <div className="hbar-meta">
                    <CatChip cat={c} />
                    <span>
                      {n} of {c.cap}
                    </span>
                  </div>
                  <div className="hbar-track">
                    <motion.i
                      style={{ background: `linear-gradient(90deg, hsl(${c.hue} 60% 62%), hsl(${c.hue} 55% 40%))` }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(n / max) * 100}%` }}
                      transition={{ delay: 0.2 + i * 0.08, type: 'spring', stiffness: 90, damping: 20 }}
                    />
                    <span className="hbar-cap" style={{ left: `calc(${(c.cap / max) * 100}% - 1px)` }} />
                  </div>
                </div>
              )
            })}
          </div>
          {open && (
            <>
              <div className="divider" style={{ margin: '22px 0 18px' }} />
              <div className="row" style={{ gap: 16 }}>
                <Ring value={openDone} max={Math.max(openAssign.length, 1)} size={64} stroke={7}>
                  {pct(openDone, openAssign.length)}%
                </Ring>
                <div style={{ flex: 1 }}>
                  <strong>{open.name} judging</strong>
                  <p className="muted" style={{ fontSize: 13.5 }}>
                    {openDone} submitted, {openAssign.filter((a) => d.evalFor(a.id)?.status === 'draft').length} drafts, {openAssign.filter((a) => !d.evalFor(a.id)).length} not started. Window closes {relTime(open.closesAt)}.
                  </p>
                </div>
                <Link to="/o/judging" className="btn btn--soft btn--sm">
                  Open judging
                </Link>
              </div>
            </>
          )}
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Live leaderboard</h3>
              <p>Qualifying total so far. Only you can see this.</p>
            </div>
            <Badge tone="maroon" live>
              Live
            </Badge>
          </div>
          <Leaderboard d={d} limit={7} />
        </Section>
      </div>

      <div className="split-even" style={{ marginTop: 16 }}>
        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Needs your attention</h3>
              <p>Decisions waiting on the organizer.</p>
            </div>
          </div>
          {attention.length === 0 ? (
            <p className="muted">All clear. Nothing is waiting on you.</p>
          ) : (
            <div className="list">
              {attention.map((a) => (
                <Link key={a.label} to={a.to} className="list-row">
                  <TileIcon color={a.color}>{a.icon}</TileIcon>
                  <span className="grow">
                    <span className="title">
                      <strong className="tabular">{a.n}</strong> {a.label}
                    </span>
                  </span>
                  <ChevronRight size={16} className="faint" />
                </Link>
              ))}
            </div>
          )}
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Recent activity</h3>
              <p>From the audit log.</p>
            </div>
            <Link to="/o/history?tab=audit" className="btn btn--ghost btn--sm">
              Audit log <ChevronRight size={15} />
            </Link>
          </div>
          {(audit.data ?? []).slice(0, 5).map((e) => (
            <div key={e.id} className="feed-item">
              {(() => {
                const who = people.find((p) => p.id === e.actorId)
                return (
                  <>
                    <span className="feed-avatar">
                      <Avatar person={who} name={who ? undefined : 'System'} size={32} />
                      <span className="feed-badge">{ACTIVITY_ICON[e.entity] ?? <CalendarClock />}</span>
                    </span>
                    <div>
                      <p>
                        <strong>{who ? fullName(who) : 'System'}</strong> <span className="muted">{e.action.charAt(0).toLowerCase() + e.action.slice(1)}</span>
                      </p>
                      {e.reason && <p className="feed-reason">“{e.reason}”</p>}
                      <time>{relTime(e.at)}</time>
                    </div>
                  </>
                )
              })()}
            </div>
          ))}
        </Section>
      </div>
    </>
  )
}
