import { ArrowRight, CalendarDays, Crown, Megaphone, QrCode, ShieldAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { Participant } from '../../domain/types'
import { fmtDay, fmtTime, num, relTime } from '../../lib/format'
import { Avatar, Badge, Callout, Empty, PageHeader, QR, Section } from '../../ui/bits'
import { Glass } from '../../ui/Glass'
import { rise } from '../../ui/motion'
import { Countdown } from '../judge/Queue'
import { qrPayload } from '../shared/AttendanceBoard'
import { CatChip, StageBadge } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { mySessions, myTeam, roundProgress } from './myTeam'
import { RoundDots } from './RoundSteps'

export function ParticipantHome() {
  const { d, me } = usePortal()
  if (!d) return <PageSkeleton />
  const p = me as Participant
  const team = myTeam(d, p.id)
  const { b } = d
  if (!team) return <Empty icon={<ShieldAlert />} title="You are not in a team yet">Ask your teacher in charge to add you to a team from the school account.</Empty>
  const members = d.members(team.id)
  const next = mySessions(d, team).find((x) => new Date(x.endsAt).getTime() > Date.now())
  const lead = b.memberships.find((m) => m.teamId === team.id && m.isLead)
  const released = b.stages.filter((s) => s.releaseStatus === 'released')
  const s = d.standing(team.id)

  return (
    <>
      <PageHeader eyebrow={b.competition.name} title={`Hi ${p.firstName}`}>
        You are in <strong>{team.name}</strong> from {d.inst(team.institutionId)?.name}.
      </PageHeader>

      {!p.guardianConsent && (
        <motion.div variants={rise} style={{ marginBottom: 16 }}>
          <Callout tone="amber" icon={<ShieldAlert />}>
            We still need consent from your parent or guardian. Your teacher in charge records it from the school account. You cannot take part in rounds without it.
          </Callout>
        </motion.div>
      )}

      <div className="split">
        <motion.div variants={rise}>
          <Glass className="hero-card hero-card--maroon" specular={false}>
            {next ? (
              <div style={{ display: 'grid', gap: 14 }}>
                <Badge live>Up next</Badge>
                <div>
                  <h2>{next.title}</h2>
                  <p className="muted" style={{ marginTop: 6 }}>
                    {fmtDay(next.startsAt)}, {fmtTime(next.startsAt)}. {b.venues.find((v) => v.id === next.venueId)?.name}, {b.venues.find((v) => v.id === next.venueId)?.city}
                  </p>
                </div>
                {new Date(next.startsAt).getTime() > Date.now() ? <Countdown to={next.startsAt} /> : <p>Happening now. Show your digital ID at check in.</p>}
                <div className="row wrap">
                  <Link to="/p/id" className="btn btn--glass">
                    <QrCode size={16} /> Show my digital ID
                  </Link>
                  <Link to="/p/schedule" className="btn btn--glass">
                    <CalendarDays size={16} /> Full schedule
                  </Link>
                </div>
              </div>
            ) : (
              <h2>The competition is over. Thank you for taking part.</h2>
            )}
          </Glass>
        </motion.div>

        <Section className="glass card">
          <Link to="/p/id" className="mini-pass">
            <div className="mini-pass-qr">
              <QR value={qrPayload(p.id)} size={88} />
            </div>
            <div>
              <span className="eyebrow">Digital ID</span>
              <strong style={{ display: 'block', fontSize: 16, marginTop: 4 }}>
                {p.firstName} {p.lastName}
              </strong>
              <span className="faint" style={{ fontSize: 13 }}>
                Tap to open full screen
              </span>
            </div>
            <ArrowRight size={18} className="faint" style={{ marginLeft: 'auto' }} />
          </Link>
        </Section>
      </div>

      <div className="split-even" style={{ marginTop: 16 }}>
        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>{team.name}</h3>
              <p>{d.inst(team.institutionId)?.name}</p>
            </div>
            <CatChip cat={d.cat(team.allocatedCategoryId)} />
          </div>
          <div className="list">
            {members.map((m) => (
              <div key={m.id} className="list-row">
                <Avatar person={m} size={34} />
                <div className="grow">
                  <div className="title">
                    {m.firstName} {m.lastName} {m.id === p.id && <span className="faint">(you)</span>}
                  </div>
                  <div className="sub">{m.grade}</div>
                </div>
                {lead?.participantId === m.id && (
                  <Badge tone="amber" icon={<Crown />}>
                    Lead
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Your rounds</h3>
              <p>{released.length ? `Marks released for ${released.length} stage${released.length > 1 ? 's' : ''}.` : 'Marks appear here once organizers release them.'}</p>
            </div>
            <Link to="/p/rounds" className="btn btn--ghost btn--sm">
              All rounds <ArrowRight size={14} />
            </Link>
          </div>
          <div className="list">
            {b.stages.map((st) => (
              <div key={st.id} className="list-row">
                <RoundDots progress={roundProgress(d, st, team.id)} />
                <div className="grow">
                  <div className="title">{st.name}</div>
                  <div className="sub">{roundProgress(d, st, team.id).note}</div>
                </div>
                {st.releaseStatus === 'released' ? (
                  <strong className="tabular">
                    {num(s?.stageScores[st.id])} <span className="faint">/ {st.maxTotal}</span>
                  </strong>
                ) : (
                  <StageBadge d={d} stage={st} />
                )}
              </div>
            ))}
          </div>
        </Section>
      </div>

      {b.announcements.length > 0 && (
        <Section className="glass card" style={{ marginTop: 16 }}>
          <div className="card-head">
            <h3>Announcements</h3>
            <Megaphone size={18} className="faint" />
          </div>
          {b.announcements.slice(0, 3).map((a) => (
            <div key={a.id} className="feed-item">
              <span className="tile-icon">
                <Megaphone />
              </span>
              <div>
                <strong>{a.title}</strong>
                <p className="muted">{a.body}</p>
                <time>{relTime(a.at)}</time>
              </div>
            </div>
          ))}
        </Section>
      )}
    </>
  )
}
