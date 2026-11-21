import { EyeOff, MessageSquareQuote, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import type { Derived } from '../../domain/derive'
import type { Coordinator, Participant, Stage, Team } from '../../domain/types'
import { num, pct } from '../../lib/format'
import { Avatar, Badge, Bar, Empty, PageHeader, Ring, Section } from '../../ui/bits'
import { Glass } from '../../ui/Glass'
import { listItem, listParent, rise } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { myTeam } from '../participant/myTeam'
import { CatChip } from './common'
import { PageSkeleton, usePortal } from './usePortal'

/** Released results only. Used by participants and coordinators. */
export function SharedResults() {
  const { d, me } = usePortal()
  const [cat, setCat] = useState<string>('mine')
  if (!d) return <PageSkeleton />
  const { b } = d
  const released = b.stages.filter((s) => s.releaseStatus === 'released')
  const mine: Team[] =
    me.role === 'participant'
      ? [myTeam(d, me.id)].filter((t): t is Team => !!t)
      : b.teams.filter((t) => t.institutionId === (me as Coordinator | Participant).institutionId)
  const mineIds = new Set(mine.map((t) => t.id))

  if (!released.length)
    return (
      <>
        <PageHeader eyebrow="Results" title="Results" />
        <Empty icon={<EyeOff />} title="No results released yet">
          Organizers release marks stage by stage. You will see them here the moment they do.
        </Empty>
      </>
    )

  const releasedTotal = (teamId: string) => released.reduce((a, s) => a + (d.standing(teamId)?.stageScores[s.id] ?? 0), 0)
  const max = released.reduce((a, s) => a + s.maxTotal, 0)
  const rankIn = (teamId: string, pool: Team[]) => {
    const v = releasedTotal(teamId)
    return pool.filter((t) => releasedTotal(t.id) > v).length + 1
  }
  const pickCat = cat === 'mine' ? mine[0]?.allocatedCategoryId : cat
  const rows = b.teams
    .filter((t) => !pickCat || t.allocatedCategoryId === pickCat)
    .map((t) => ({ t, v: releasedTotal(t.id) }))
    .sort((a, z) => z.v - a.v)
  const hidden = b.stages.filter((s) => s.releaseStatus !== 'released' && d.stageState(s) !== 'upcoming')

  return (
    <>
      <PageHeader eyebrow="Released results" title="Results">
        Marks from {released.map((s) => s.name.toLowerCase()).join(' and ')}.{' '}
        {hidden.length ? `${hidden.map((s) => s.name).join(' and ')} ${hidden.length > 1 ? 'appear' : 'appears'} once organizers release ${hidden.length > 1 ? 'them' : 'it'}.` : ''}
      </PageHeader>

      <div className="stack" style={{ gap: 16 }}>
        {mine.map((t) => {
          const total = releasedTotal(t.id)
          const sameCat = b.teams.filter((x) => x.allocatedCategoryId === t.allocatedCategoryId)
          return (
            <motion.div key={t.id} variants={rise}>
              <Glass className="card results-hero">
                <div className="results-hero-top">
                  <Ring value={total} max={max} size={112} stroke={10}>
                    <span style={{ display: 'grid', justifyItems: 'center', lineHeight: 1.1 }}>
                      <strong style={{ fontSize: 26, fontFamily: 'var(--font-display)', letterSpacing: '-0.04em' }}>{num(Math.round(total * 10) / 10)}</strong>
                      <small className="faint" style={{ fontSize: 11, fontWeight: 500 }}>
                        of {max}
                      </small>
                    </span>
                  </Ring>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="row" style={{ gap: 10 }}>
                      <Avatar name={t.name} size={32} />
                      <h2 style={{ fontSize: 22 }}>{t.name}</h2>
                    </div>
                    <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
                      <CatChip cat={d.cat(t.allocatedCategoryId)} />
                      <Badge tone="maroon" icon={<Trophy />}>
                        #{rankIn(t.id, sameCat)} of {sameCat.length} in category
                      </Badge>
                      <Badge>
                        #{rankIn(t.id, b.teams)} of {b.teams.length} overall
                      </Badge>
                    </div>
                    <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
                      {pct(total, max)}% of the released points.
                    </p>
                  </div>
                </div>
                <div className="results-stages">
                  {released.map((s) => (
                    <StageBreakdown key={s.id} d={d} stage={s} teamId={t.id} />
                  ))}
                </div>
              </Glass>
            </motion.div>
          )
        })}

        <Section className="glass card">
          <div className="card-head" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3>Category table</h3>
              <p>Out of {max} released points.</p>
            </div>
            <Segmented label="Category" value={cat} onChange={setCat} options={[{ value: 'mine', label: 'My category' }, ...b.categories.map((c) => ({ value: c.id, label: c.code }))]} />
          </div>
          <motion.div key={cat} variants={listParent} initial="initial" animate="enter">
            {rows.map((r, i) => (
              <motion.div key={r.t.id} variants={listItem} className={mineIds.has(r.t.id) ? 'lb-row lb-row--me' : 'lb-row'}>
                <span className="lb-rank">{i + 1}</span>
                <Avatar name={r.t.name} size={34} />
                <span style={{ display: 'grid', minWidth: 0 }}>
                  <strong style={{ fontWeight: 600 }}>
                    {r.t.name} {mineIds.has(r.t.id) && <span className="faint">(you)</span>}
                  </strong>
                  <small className="faint">{d.inst(r.t.institutionId)?.name}</small>
                </span>
                <span className="lb-score">{num(Math.round(r.v * 10) / 10)}</span>
              </motion.div>
            ))}
          </motion.div>
        </Section>
      </div>
    </>
  )
}

/** One released stage: the score, how it splits by criterion, and what the judges wrote. */
function StageBreakdown({ d, stage, teamId }: { d: Derived; stage: Stage; teamId: string }) {
  const score = d.standing(teamId)?.stageScores[stage.id]
  const evals = d.b.assignments
    .filter((a) => a.stageId === stage.id && a.teamId === teamId)
    .map((a) => d.evalFor(a.id))
    .filter((e) => e && e.status !== 'draft')
  const crit = d.b.criteria.filter((c) => c.stageId === stage.id)
  const notes = evals.map((e) => e!.comment).filter(Boolean)
  const subs = d.b.submissions.filter((x) => x.stageId === stage.id && x.teamId === teamId && x.isFinal)
  return (
    <div className="results-stage">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>{stage.name}</strong>
        <span className="tabular">
          <strong style={{ fontSize: 17 }}>{num(score)}</strong> <span className="faint">/ {stage.maxTotal}</span>
        </span>
      </div>
      <Bar value={score ?? 0} max={stage.maxTotal} />
      {stage.kind === 'coding' ? (
        <div className="results-crit">
          {d.b.questions
            .filter((q) => q.stageId === stage.id && !q.practice)
            .map((q) => {
              const s = subs.find((x) => x.questionId === q.id)
              return (
                <div key={q.id} className="results-crit-row">
                  <span>{q.title}</span>
                  <span className="faint tabular">{s ? `${s.passed} of ${s.total} tests` : 'Not submitted'}</span>
                </div>
              )
            })}
        </div>
      ) : (
        <>
          <div className="results-crit">
            {crit.map((c) => {
              const vals = evals.map((e) => e!.scores[c.id]).filter((v): v is number => v != null)
              const avg = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null
              return (
                <div key={c.id} className="results-crit-row">
                  <span>
                    {c.name} <span className="faint">{c.weight}%</span>
                  </span>
                  <span className="results-crit-bar">
                    <Bar value={avg ?? 0} max={c.maxMark} color="linear-gradient(90deg, var(--maroon-300), var(--maroon-500))" />
                  </span>
                  <span className="tabular faint">
                    {num(avg == null ? null : Math.round(avg * 10) / 10)} / {c.maxMark}
                  </span>
                </div>
              )
            })}
          </div>
          {notes.length > 0 && (
            <div className="feedback">
              <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquareQuote size={13} /> Feedback from the judges
              </div>
              {notes.map((n, i) => (
                <blockquote key={i}>
                  “{n}”<cite>Judge {i + 1}</cite>
                </blockquote>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
