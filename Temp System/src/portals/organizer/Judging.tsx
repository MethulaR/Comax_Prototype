import { ArrowRight, Check, Crown, GitCompareArrows, Search, ShieldBan, Sparkles, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import { evaluationTotal } from '../../domain/scoring'
import { fullName, num, relTime } from '../../lib/format'
import { Avatar, Badge, Bar, Empty, PageHeader, Ring, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { StageBadge } from '../shared/common'
import { SimilarityFlags } from '../shared/SimilarityFlags'
import { PageSkeleton, usePortal } from '../shared/usePortal'

type Tab = 'assignments' | 'corrections' | 'flags' | 'judges'
type TeamFilter = 'all' | 'short' | 'progress' | 'complete'

export function Judging() {
  const { d } = usePortal()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'assignments'
  if (!d) return <PageSkeleton />
  const { b } = d
  return (
    <>
      <PageHeader eyebrow="Digital judging" title="Judging">
        Assign judges without conflicts of interest, follow marking as it happens, and approve every correction.
      </PageHeader>
      <div className="toolbar">
        <Segmented
          label="View"
          value={tab}
          onChange={(t) => setParams(t === 'assignments' ? {} : { tab: t })}
          options={[
            { value: 'assignments', label: 'Assignments' },
            { value: 'corrections', label: 'Corrections', count: b.corrections.filter((c) => c.status === 'pending').length },
            { value: 'flags', label: 'Similarity', count: b.flags.filter((f) => f.status === 'open').length },
            { value: 'judges', label: 'Judges', count: b.judges.length },
          ]}
        />
      </div>
      {tab === 'assignments' && <Assignments d={d} />}
      {tab === 'corrections' && <Corrections d={d} />}
      {tab === 'flags' && <SimilarityFlags d={d} />}
      {tab === 'judges' && <Judges d={d} />}
    </>
  )
}

function Assignments({ d }: { d: Derived }) {
  const { b } = d
  const judged = b.stages.filter((s) => s.kind === 'judged')
  const [stageId, setStageId] = useState(() => (judged.find((s) => d.stageState(s) === 'open') ?? judged[0])?.id)
  const [perTeam, setPerTeam] = useState(3)
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState<TeamFilter>('all')
  const [q, setQ] = useState('')
  const island = useIsland()
  const stage = d.stage(stageId)
  if (!stage) return <Empty icon={<Sparkles />} title="No judged stages yet" />
  const as = b.assignments.filter((a) => a.stageId === stage.id)
  const teams = stage.finalistsOnly ? b.teams.filter((t) => d.standing(t.id)?.isFinalist) : b.teams
  const statusOf = (aId: string) => d.evalFor(aId)?.status
  const done = (aId: string) => ['submitted', 'locked'].includes(statusOf(aId) ?? '')
  const teamState = (teamId: string) => {
    const panel = as.filter((a) => a.teamId === teamId)
    if (panel.length < perTeam) return 'short'
    return panel.every((a) => done(a.id)) ? 'complete' : 'progress'
  }
  const counts = { all: teams.length, short: 0, progress: 0, complete: 0 } as Record<TeamFilter, number>
  teams.forEach((t) => counts[teamState(t.id)]++)
  const shown = teams.filter((t) => (filter === 'all' || teamState(t.id) === filter) && (!q || t.name.toLowerCase().includes(q.toLowerCase())))

  return (
    <>
      <Section className="glass card">
        <div className="card-head" style={{ flexWrap: 'wrap' }}>
          <div className="row wrap">
            <select className="select" style={{ width: 'auto' }} value={stage.id} onChange={(e) => setStageId(e.target.value)} aria-label="Stage">
              {judged.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <StageBadge d={d} stage={stage} />
          </div>
          <div className="row">
            <label className="row faint" style={{ fontSize: 13 }}>
              Judges per team
              <select className="select" style={{ width: 70, height: 34 }} value={perTeam} onChange={(e) => setPerTeam(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Button
              variant="primary"
              size="sm"
              icon={<Sparkles />}
              loading={busy}
              onClick={async () => {
                setBusy(true)
                await island.run(data.autoAssign(stage.id, perTeam), (n) => (n ? `${n} assignments added` : 'Every team already has enough judges'), 'Conflicts of interest were skipped and workload balanced.')
                setBusy(false)
              }}
            >
              Auto assign
            </Button>
          </div>
        </div>
        <div className="judge-strip">
          {b.judges.map((j) => {
            const mine = as.filter((a) => a.judgeId === j.id)
            const done = mine.filter((a) => ['submitted', 'locked'].includes(statusOf(a.id) ?? '')).length
            return (
              <div key={j.id} className="judge-chip">
                <Ring value={done} max={Math.max(mine.length, 1)} size={46} stroke={5}>
                  <Avatar person={j} size={30} />
                </Ring>
                <div style={{ minWidth: 0 }}>
                  <strong>
                    {j.firstName} {j.isChief && <Crown size={12} style={{ display: 'inline', color: 'var(--amber)' }} />}
                  </strong>
                  <small className="tabular">
                    {done}/{mine.length} done
                  </small>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      <Section className="glass card" style={{ marginTop: 16 }}>
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <Segmented
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All teams', count: counts.all },
              { value: 'short', label: 'Needs judges', count: counts.short },
              { value: 'progress', label: 'In progress', count: counts.progress },
              { value: 'complete', label: 'Complete', count: counts.complete },
            ]}
          />
          <label className="input-wrap">
            <Search />
            <input className="input" placeholder="Search teams" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
        {shown.length === 0 ? (
          <Empty icon={<Sparkles />} title={filter === 'short' ? 'Every team has a full panel' : 'No teams here'}>
            {filter === 'short' ? `Each team has at least ${perTeam} judges.` : 'Try another filter.'}
          </Empty>
        ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Panel</th>
                <th>Progress</th>
                <th>Add judge</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => {
                const panel = as.filter((a) => a.teamId === t.id)
                const n = panel.filter((a) => done(a.id)).length
                return (
                  <tr key={t.id}>
                    <td style={{ minWidth: 200 }}>
                      <span className="row">
                        <Avatar name={t.name} size={30} />
                        <span style={{ display: 'grid' }}>
                          <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                          <small className="faint">{d.inst(t.institutionId)?.name}</small>
                        </span>
                      </span>
                    </td>
                    <td>
                      <div className="row wrap" style={{ gap: 6 }}>
                        <AnimatePresence initial={false}>
                          {panel.map((a) => {
                            const j = d.judge(a.judgeId)
                            const st = statusOf(a.id)
                            return (
                              <motion.span key={a.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring.ui} className="panel-chip" data-status={st ?? 'none'}>
                                <i />
                                {j?.firstName} {j?.lastName[0]}.{j?.isChief && <Crown size={11} />}
                                {(!st || st === 'draft') && (
                                  <button aria-label={`Remove ${j?.firstName}`} onClick={() => island.run(data.unassignJudge(a.id), 'Judge removed')}>
                                    <X size={12} />
                                  </button>
                                )}
                              </motion.span>
                            )
                          })}
                        </AnimatePresence>
                        {!panel.length && <span className="faint">No judges yet</span>}
                      </div>
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <div className="mini-progress">
                        <Bar value={n} max={Math.max(panel.length, 1)} color={n === panel.length && n > 0 ? 'var(--green)' : undefined} />
                        <span className="tabular faint">
                          {n}/{panel.length}
                        </span>
                      </div>
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ height: 32, fontSize: 13, width: 170 }}
                        value=""
                        onChange={(e) => e.target.value && island.run(data.assignJudge(e.target.value, stage.id, t.id), 'Judge assigned')}
                        aria-label={`Add judge to ${t.name}`}
                      >
                        <option value="">Choose a judge</option>
                        {b.judges
                          .filter((j) => !panel.some((a) => a.judgeId === j.id))
                          .map((j) => {
                            const conflict = b.conflicts.some((c) => c.judgeId === j.id && c.institutionId === t.institutionId)
                            return (
                              <option key={j.id} value={j.id} disabled={conflict}>
                                {fullName(j)}
                                {conflict ? ' (conflict)' : ''}
                              </option>
                            )
                          })}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        )}
        <div className="row wrap faint" style={{ gap: 16, fontSize: 12.5, marginTop: 12 }}>
          <span className="legend" data-status="submitted">
            <i /> Submitted
          </span>
          <span className="legend" data-status="draft">
            <i /> Draft
          </span>
          <span className="legend" data-status="none">
            <i /> Not started
          </span>
          <span className="legend" data-status="locked">
            <i /> Locked
          </span>
        </div>
      </Section>
    </>
  )
}

function Corrections({ d }: { d: Derived }) {
  const island = useIsland()
  const [busy, setBusy] = useState<string | null>(null)
  const { b } = d
  const rows = [...b.corrections].sort((a, z) => Number(z.status === 'pending') - Number(a.status === 'pending') || z.requestedAt.localeCompare(a.requestedAt))
  if (!rows.length) return <Empty icon={<GitCompareArrows />} title="No correction requests" />
  return (
    <Section className="glass card">
      <div className="card-head">
        <div>
          <h3>Mark corrections</h3>
          <p>Submitted marks are locked. A judge asks, you approve, and the change is logged with who, when and why.</p>
        </div>
      </div>
      <div className="list">
        {rows.map((c) => {
          const e = b.evaluations.find((x) => x.id === c.evaluationId)
          const a = b.assignments.find((x) => x.id === e?.assignmentId)
          const crit = b.criteria.find((x) => x.id === c.criterionId)
          const stage = d.stage(a?.stageId)
          const judge = d.judge(c.requestedBy)
          const critList = b.criteria.filter((x) => x.stageId === stage?.id)
          const before = e && stage ? evaluationTotal(stage, critList, e.scores) : 0
          const after = e && stage ? evaluationTotal(stage, critList, { ...e.scores, [c.criterionId]: c.to }) : 0
          return (
            <motion.div layout key={c.id} className="list-row correction" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <Avatar person={judge} size={36} />
              <div className="grow" style={{ display: 'grid', gap: 6, minWidth: 240 }}>
                <div className="row wrap" style={{ gap: 6 }}>
                  <strong style={{ fontWeight: 600 }}>{fullName(judge)}</strong>
                  <span className="faint">for</span>
                  <strong style={{ fontWeight: 600 }}>{d.team(a?.teamId ?? '')?.name}</strong>
                  <Badge>{stage?.name}</Badge>
                </div>
                <div className="delta">
                  <span>{crit?.name}</span>
                  <span className="delta-from tabular">{c.from}</span>
                  <ArrowRight size={14} />
                  <span className="delta-to tabular">{c.to}</span>
                  <span className="faint">
                    of {crit?.maxMark}. Judge total {num(before)} becomes {num(after)}.
                  </span>
                </div>
                <span className="faint" style={{ fontSize: 13 }}>
                  “{c.reason}” Asked {relTime(c.requestedAt)}.
                </span>
              </div>
              {c.status === 'pending' ? (
                <div className="row" style={{ gap: 6 }}>
                  <Button size="sm" variant="ghost" icon={<X />} disabled={!!busy} onClick={async () => {
                    setBusy(c.id)
                    await island.run(data.decideCorrection(c.id, false), 'Correction rejected')
                    setBusy(null)
                  }}>
                    Reject
                  </Button>
                  <Button size="sm" variant="primary" icon={<Check />} loading={busy === c.id} onClick={async () => {
                    setBusy(c.id)
                    await island.run(data.decideCorrection(c.id, true), 'Correction approved', 'Totals and rankings updated.')
                    setBusy(null)
                  }}>
                    Approve
                  </Button>
                </div>
              ) : (
                <Badge tone={c.status === 'approved' ? 'green' : 'red'} dot>
                  {c.status === 'approved' ? 'Approved' : 'Rejected'}
                </Badge>
              )}
            </motion.div>
          )
        })}
      </div>
    </Section>
  )
}

function Judges({ d }: { d: Derived }) {
  const { b } = d
  return (
    <Section className="glass card">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Judge</th>
              <th>Expertise</th>
              <th>Conflicts of interest</th>
              <th className="num">Assigned</th>
            </tr>
          </thead>
          <tbody>
            {b.judges.map((j) => (
              <tr key={j.id}>
                <td>
                  <span className="row">
                    <Avatar person={j} size={30} />
                    <span style={{ display: 'grid' }}>
                      <strong style={{ fontWeight: 600 }}>
                        {fullName(j)} {j.isChief && <Badge tone="amber">Chief</Badge>}
                      </strong>
                      <small className="faint">{j.email}</small>
                    </span>
                  </span>
                </td>
                <td className="muted">{j.expertise}</td>
                <td>
                  {b.conflicts
                    .filter((c) => c.judgeId === j.id)
                    .map((c) => (
                      <Badge key={c.id} tone="red" icon={<ShieldBan />}>
                        {d.inst(c.institutionId)?.name}
                      </Badge>
                    ))}
                  {!b.conflicts.some((c) => c.judgeId === j.id) && <span className="faint">None</span>}
                </td>
                <td className="num">{b.assignments.filter((a) => a.judgeId === j.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}
