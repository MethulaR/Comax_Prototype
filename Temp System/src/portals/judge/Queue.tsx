import { ArrowRight, ChevronRight, CircleCheck, Clock, Lock, PencilLine, Send, TriangleAlert } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { evaluationTotal } from '../../domain/scoring'
import type { Judge } from '../../domain/types'
import { fmtDate, fmtTime, num } from '../../lib/format'
import { Avatar, Badge, Empty, PageHeader, Ring, Section } from '../../ui/bits'
import { Glass } from '../../ui/Glass'
import { listItem, listParent, rise } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { CatChip } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { judgeQueue, nextUnfinished, type QueueState } from './queueModel'

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const ms = Math.max(0, new Date(to).getTime() - now)
  const parts = [
    { v: Math.floor(ms / 86400000), l: 'days' },
    { v: Math.floor(ms / 3600000) % 24, l: 'hours' },
    { v: Math.floor(ms / 60000) % 60, l: 'min' },
    { v: Math.floor(ms / 1000) % 60, l: 'sec' },
  ]
  return (
    <div className="count-digits" role="timer">
      {parts.map((p) => (
        <div key={p.l}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.strong key={p.v} initial={{ y: -10, opacity: 0, filter: 'blur(3px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} exit={{ y: 10, opacity: 0, filter: 'blur(3px)' }} transition={{ duration: 0.28 }}>
              {String(p.v).padStart(2, '0')}
            </motion.strong>
          </AnimatePresence>
          <small>{p.l}</small>
        </div>
      ))}
    </div>
  )
}

type Filter = 'todo' | 'done' | 'all'

const STATE_BADGE: Record<QueueState, (filled: number, of: number) => React.ReactNode> = {
  todo: () => <Badge icon={<Clock />}>To mark</Badge>,
  draft: (f, o) => (
    <Badge tone="amber" icon={<PencilLine />}>
      Draft {f}/{o}
    </Badge>
  ),
  ready: () => (
    <Badge tone="blue" icon={<Send />}>
      Ready to submit
    </Badge>
  ),
  done: () => null,
}

export function JudgeQueue() {
  const { d, me } = usePortal()
  const [filter, setFilter] = useState<Filter>('todo')
  if (!d) return <PageSkeleton />
  const judge = me as Judge
  const { b } = d
  const items = judgeQueue(d)
  const open = [...new Map(items.map((x) => [x.stage.id, x.stage])).values()]
  const done = items.filter((x) => x.state === 'done').length
  const next = nextUnfinished(items)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const earlier = b.assignments.filter((a) => d.stageState(d.stage(a.stageId)!) === 'closed')
  const shown = items.filter((x) => filter === 'all' || (filter === 'done' ? x.state === 'done' : x.state !== 'done'))
  const closesSoon = open.find((s) => new Date(s.closesAt).getTime() - Date.now() < 6 * 3600000)

  return (
    <>
      <PageHeader eyebrow={judge.isChief ? 'Chief judge' : 'Judge'} title={`${greet}, ${judge.firstName}`}>
        You only see the teams assigned to you. Teams from institutions you are linked to are never assigned to you.
      </PageHeader>

      {open.map((stage) => {
        const mine = items.filter((x) => x.stage.id === stage.id)
        const n = mine.filter((x) => x.state === 'done').length
        const all = n === mine.length
        return (
          <motion.div key={stage.id} variants={rise}>
            <Glass className="hero-card hero-card--maroon judge-hero" specular={false}>
              <div className="judge-hero-main">
                <Badge live>Judging open</Badge>
                <h2>{stage.name}</h2>
                <p className="muted">
                  {all ? 'Every team is marked. Thank you.' : `${n} of ${mine.length} teams marked.`} The window closes {fmtDate(stage.closesAt)} at {fmtTime(stage.closesAt)}.
                </p>
                {next && next.stage.id === stage.id ? (
                  <Link to={`/j/evaluate/${next.a.id}`} className="btn btn--lg judge-cta">
                    {next.state === 'todo' ? 'Start with' : 'Continue with'} {d.team(next.a.teamId)?.name} <ArrowRight size={17} />
                  </Link>
                ) : (
                  all && (
                    <span className="row" style={{ gap: 6 }}>
                      <CircleCheck size={18} /> All submitted
                    </span>
                  )
                )}
              </div>
              <div className="judge-hero-side">
                <Countdown to={stage.closesAt} />
                <Ring value={n} max={Math.max(mine.length, 1)} size={92} stroke={9} color="#fff" track="rgba(255,255,255,0.18)">
                  <span style={{ color: '#fff', display: 'grid', justifyItems: 'center', lineHeight: 1.1 }}>
                    <strong style={{ fontSize: 20, fontFamily: 'var(--font-display)' }}>
                      {n}/{mine.length}
                    </strong>
                    <small style={{ fontSize: 10.5, opacity: 0.75, fontWeight: 500 }}>marked</small>
                  </span>
                </Ring>
              </div>
            </Glass>
          </motion.div>
        )
      })}

      {closesSoon && items.some((x) => x.state !== 'done' && x.stage.id === closesSoon.id) && (
        <motion.div variants={rise} className="callout callout--amber" style={{ marginTop: 12 }}>
          <TriangleAlert size={18} />
          <span>The {closesSoon.name.toLowerCase()} window closes at {fmtTime(closesSoon.closesAt)}. Drafts that are not submitted by then do not count.</span>
        </motion.div>
      )}

      <Section className="glass card" style={{ marginTop: 16 }}>
        <div className="card-head" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3>Your teams</h3>
            <p>Drafts save as you go. Submitting locks your marks.</p>
          </div>
          {items.length > 0 && (
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'todo', label: 'To do', count: items.length - done },
                { value: 'done', label: 'Submitted', count: done },
                { value: 'all', label: 'All', count: items.length },
              ]}
            />
          )}
        </div>
        {!items.length ? (
          <Empty icon={<CircleCheck />} title="Nothing to mark right now">
            You will see teams here when a judging window opens.
          </Empty>
        ) : !shown.length ? (
          <Empty icon={<CircleCheck />} title={filter === 'todo' ? 'All caught up' : 'Nothing submitted yet'}>
            {filter === 'todo' ? 'Every team in your queue is submitted.' : 'Teams you submit show up here.'}
          </Empty>
        ) : (
          <motion.div key={filter} className="list" variants={listParent} initial="initial" animate="enter">
            {shown.map((x) => {
              const t = d.team(x.a.teamId)!
              const e = d.evalFor(x.a.id)
              const crit = b.criteria.filter((c) => c.stageId === x.stage.id)
              const project = b.projects.find((p) => p.teamId === t.id && p.stageId === x.stage.id)
              return (
                <motion.div key={x.a.id} variants={listItem}>
                  <Link to={`/j/evaluate/${x.a.id}`} className="list-row queue-row" data-state={x.state}>
                    <span className="queue-avatar">
                      <Avatar name={t.name} size={42} />
                      {x.state !== 'todo' && x.state !== 'done' && (
                        <svg className="queue-arc" viewBox="0 0 48 48" aria-hidden="true">
                          <circle cx="24" cy="24" r="22.5" pathLength={1} strokeDasharray={`${x.filled / x.of} 1`} />
                        </svg>
                      )}
                    </span>
                    <div className="grow">
                      <div className="title">{t.name}</div>
                      <div className="sub">{project ? project.title : <span style={{ color: 'var(--amber)' }}>No project submitted yet</span>}</div>
                    </div>
                    <CatChip cat={d.cat(t.allocatedCategoryId)} />
                    {x.state === 'done' && e ? (
                      <Badge tone="green" icon={<Lock />}>
                        {num(evaluationTotal(x.stage, crit, e.scores))} / {x.stage.maxTotal}
                      </Badge>
                    ) : (
                      STATE_BADGE[x.state](x.filled, x.of)
                    )}
                    <ChevronRight size={18} className="faint" />
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </Section>

      {earlier.length > 0 && (
        <Section className="glass card" style={{ marginTop: 16 }}>
          <div className="card-head">
            <div>
              <h3>Earlier stages</h3>
              <p>Locked. Open one to ask for a correction.</p>
            </div>
          </div>
          <div className="list">
            {earlier.slice(0, 12).map((a) => {
              const stage = d.stage(a.stageId)!
              const e = d.evalFor(a.id)
              return (
                <Link key={a.id} to={`/j/evaluate/${a.id}`} className="list-row">
                  <Avatar name={d.team(a.teamId)?.name ?? ''} size={32} />
                  <div className="grow">
                    <div className="title">{d.team(a.teamId)?.name}</div>
                    <div className="sub">{stage.name}</div>
                  </div>
                  {e && (
                    <span className="tabular faint">
                      {num(evaluationTotal(stage, b.criteria.filter((c) => c.stageId === stage.id), e.scores))} / {stage.maxTotal}
                    </span>
                  )}
                  <ChevronRight size={16} className="faint" />
                </Link>
              )
            })}
          </div>
        </Section>
      )}
    </>
  )
}
