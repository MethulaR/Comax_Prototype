import { ArrowRight, CircleCheck, CircleX, Clock, GitCompareArrows } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import type { MarkCorrection } from '../../domain/types'
import { relTime } from '../../lib/format'
import { Avatar, Badge, Empty, PageHeader, Section } from '../../ui/bits'
import { listItem, listParent } from '../../ui/motion'
import { StatTile } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function JudgeCorrections() {
  const { d } = usePortal()
  if (!d) return <PageSkeleton />
  const { b } = d
  const all = [...b.corrections].sort((a, z) => z.requestedAt.localeCompare(a.requestedAt))
  const waiting = all.filter((c) => c.status === 'pending')
  const decided = all.filter((c) => c.status !== 'pending')

  const row = (c: MarkCorrection) => {
    const e = b.evaluations.find((x) => x.id === c.evaluationId)
    const a = b.assignments.find((x) => x.id === e?.assignmentId)
    const crit = b.criteria.find((x) => x.id === c.criterionId)
    const team = d.team(a?.teamId ?? '')
    const stage = d.stage(a?.stageId)
    return (
      <motion.div key={c.id} variants={listItem}>
        <Link to={a ? `/j/evaluate/${a.id}` : '/j'} className="list-row" style={{ flexWrap: 'wrap' }}>
          <Avatar name={team?.name ?? '?'} size={38} />
          <div className="grow" style={{ minWidth: 220 }}>
            <div className="title">
              {team?.name} <span className="faint">· {crit?.name}</span>
            </div>
            <div className="sub">
              {stage?.name}. “{c.reason}”
            </div>
          </div>
          <span className="delta">
            <span className="delta-from tabular">{c.from}</span>
            <ArrowRight size={14} />
            <span className="delta-to tabular">{c.to}</span>
          </span>
          <span className="faint" style={{ fontSize: 12, minWidth: 80, textAlign: 'right' }}>
            {relTime(c.decidedAt ?? c.requestedAt)}
          </span>
          <Badge tone={c.status === 'approved' ? 'green' : c.status === 'rejected' ? 'red' : 'amber'} dot>
            {c.status === 'pending' ? 'Waiting' : c.status === 'approved' ? 'Approved' : 'Rejected'}
          </Badge>
        </Link>
      </motion.div>
    )
  }

  return (
    <>
      <PageHeader eyebrow="Controlled corrections" title="Corrections">
        Requests you have sent to change a submitted mark. An organizer approves each one, and the change is kept in the audit log.
      </PageHeader>

      {!all.length ? (
        <Section className="glass card">
          <Empty icon={<GitCompareArrows />} title="No requests yet">
            Open a submitted team from your queue and use Request correction on a criterion.
          </Empty>
        </Section>
      ) : (
        <>
          <div className="grid stats-3">
            <StatTile label="Waiting" value={waiting.length} icon={<Clock />} color="var(--amber)" />
            <StatTile label="Approved" value={decided.filter((c) => c.status === 'approved').length} icon={<CircleCheck />} color="var(--green)" />
            <StatTile label="Rejected" value={decided.filter((c) => c.status === 'rejected').length} icon={<CircleX />} color="var(--red)" />
          </div>
          {[
            { title: 'Waiting for an organizer', rows: waiting },
            { title: 'Decided', rows: decided },
          ]
            .filter((g) => g.rows.length)
            .map((g) => (
              <Section key={g.title} className="glass card" style={{ marginTop: 16 }}>
                <div className="card-head">
                  <h3>{g.title}</h3>
                </div>
                <motion.div className="list" variants={listParent} initial="initial" animate="enter">
                  {g.rows.map(row)}
                </motion.div>
              </Section>
            ))}
        </>
      )}
    </>
  )
}
