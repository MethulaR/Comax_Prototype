import { Award, Download, Eye, EyeOff, Medal, Sparkles, Trophy } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { data } from '../../data'
import type { Stage } from '../../domain/types'
import { num } from '../../lib/format'
import { Avatar, Badge, Callout, Empty, PageHeader, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { listItem, listParent } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'
import { CatChip, StageBadge } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function Results() {
  const { d } = usePortal()
  const island = useIsland()
  const [cat, setCat] = useState('all')
  const [confirm, setConfirm] = useState<Stage | null>(null)
  const [busy, setBusy] = useState(false)
  if (!d) return <PageSkeleton />
  const { b } = d

  const rows = d.standings
    .filter((s) => cat === 'all' || s.categoryId === cat)
    .map((s) => ({ ...s, shownRank: cat === 'all' ? s.rank : s.categoryRank }))
    .sort((a, z) => a.shownRank - z.shownRank)
  const qualifying = b.stages.filter((s) => s.countsToFinal && !s.finalistsOnly)
  const qualifyingMax = qualifying.reduce((a, s) => a + s.maxTotal, 0)

  const coverage = (s: Stage) => {
    if (s.kind === 'coding') return { done: new Set(b.submissions.filter((x) => x.stageId === s.id).map((x) => x.teamId)).size, of: b.teams.length }
    const as = b.assignments.filter((a) => a.stageId === s.id)
    return { done: as.filter((a) => ['submitted', 'locked'].includes(d.evalFor(a.id)?.status ?? '')).length, of: as.length }
  }

  return (
    <>
      <PageHeader
        eyebrow="Results and awards"
        title="Results"
        actions={
          <Button
            variant="primary"
            icon={<Sparkles />}
            loading={busy}
            onClick={async () => {
              setBusy(true)
              await island.run(data.publishAwards(b.competition.id), (n) => `${n} awards published`, 'Category winners and coding places are on the public page.')
              setBusy(false)
            }}
          >
            Publish awards
          </Button>
        }
      >
        Totals, rankings and finalists update as judges submit. Participants and the public only see a stage once you release it.
      </PageHeader>

      <Section className="glass card">
        <div className="card-head">
          <div>
            <h3>Release control</h3>
            <p>Hidden stages stay private to organizers, whatever their state.</p>
          </div>
        </div>
        <div className="release-grid">
          {b.stages.map((s) => {
            const c = coverage(s)
            const released = s.releaseStatus === 'released'
            return (
              <motion.div key={s.id} layout className="release-card" data-released={released}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{s.name}</strong>
                  <StageBadge d={d} stage={s} />
                </div>
                <small className="faint tabular">
                  {c.done} of {c.of} {s.kind === 'coding' ? 'teams submitted' : 'evaluations in'}
                </small>
                <Button size="sm" variant={released ? 'glass' : 'primary'} icon={released ? <EyeOff /> : <Eye />} onClick={() => setConfirm(s)}>
                  {released ? 'Hide again' : 'Release marks'}
                </Button>
              </motion.div>
            )
          })}
        </div>
      </Section>

      <div className="split" style={{ marginTop: 16 }}>
        <Section className="glass card">
          <div className="card-head" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3>Standings</h3>
              <p>Qualifying total out of {qualifyingMax}. Ties share a rank; coding runtime breaks them.</p>
            </div>
            <div className="row wrap">
              <Segmented
                label="Category"
                value={cat}
                onChange={setCat}
                options={[{ value: 'all', label: 'Overall' }, ...b.categories.map((c) => ({ value: c.id, label: c.code }))]}
              />
              <Button
                size="sm"
                icon={<Download />}
                onClick={() => {
                  const head = ['Rank', 'Team', 'Institution', 'Category', ...b.stages.map((s) => `${s.name} (of ${s.maxTotal})`), 'Qualifying total', 'Finalist']
                  const lines = rows.map((r) => {
                    const t = d.team(r.teamId)
                    return [r.shownRank, t?.name, d.inst(t?.institutionId ?? '')?.name, d.cat(r.categoryId)?.name ?? 'Not allocated', ...b.stages.map((s) => r.stageScores[s.id] ?? ''), r.total, r.isFinalist ? 'Yes' : 'No']
                  })
                  const csv = [head, ...lines].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
                  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `${b.competition.slug}-standings${cat === 'all' ? '' : `-${d.cat(cat)?.code.toLowerCase()}`}.csv`
                  a.click()
                  URL.revokeObjectURL(url)
                  island.success('Standings exported', `${rows.length} teams in a spreadsheet file.`)
                }}
              >
                Export
              </Button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 48 }}>#</th>
                  <th>Team</th>
                  {b.stages.map((s) => (
                    <th key={s.id} className="num" title={s.name}>
                      {s.name.split(' ')[0]}
                    </th>
                  ))}
                  <th className="num">Total</th>
                </tr>
              </thead>
              <motion.tbody key={cat} variants={listParent} initial="initial" animate="enter">
                {rows.map((r) => (
                  <motion.tr key={r.teamId} variants={listItem}>
                    <td>
                      <span className="rank-pill" data-rank={r.shownRank}>
                        {r.shownRank}
                      </span>
                    </td>
                    <td style={{ minWidth: 200 }}>
                      <span className="row">
                        <Avatar name={d.team(r.teamId)?.name ?? ''} size={30} />
                        <span style={{ display: 'grid' }}>
                          <strong style={{ fontWeight: 600 }}>
                            {d.team(r.teamId)?.name} {r.isFinalist && <Badge tone="maroon">Finalist</Badge>}
                          </strong>
                          <small className="faint">{d.cat(r.categoryId)?.name ?? 'Not allocated'}</small>
                        </span>
                      </span>
                    </td>
                    {b.stages.map((s) => (
                      <td key={s.id} className="num muted">
                        {num(r.stageScores[s.id])}
                      </td>
                    ))}
                    <td className="num">
                      <strong style={{ fontSize: 15 }}>{num(r.total)}</strong>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        </Section>

        <div className="stack" style={{ gap: 16 }}>
          <Section className="glass card">
            <div className="card-head">
              <div>
                <h3>Finalists</h3>
                <p>Top {b.competition.finalistsPerCategory} per category, set in Settings.</p>
              </div>
              <Trophy size={18} className="faint" />
            </div>
            <div className="stack" style={{ gap: 14 }}>
              {b.categories.map((c) => {
                const fin = d.standings.filter((s) => s.categoryId === c.id && s.isFinalist).sort((a, z) => a.categoryRank - z.categoryRank)
                return (
                  <div key={c.id} style={{ display: 'grid', gap: 6 }}>
                    <CatChip cat={c} />
                    {fin.map((f) => (
                      <div key={f.teamId} className="row" style={{ fontSize: 13.5, paddingLeft: 4 }}>
                        <span className="faint tabular" style={{ width: 16 }}>
                          {f.categoryRank}
                        </span>
                        <span className="grow" style={{ flex: 1 }}>
                          {d.team(f.teamId)?.name}
                        </span>
                        <strong className="tabular">{num(f.total)}</strong>
                      </div>
                    ))}
                    {!fin.length && <span className="faint" style={{ fontSize: 13 }}>No marks yet</span>}
                  </div>
                )
              })}
            </div>
          </Section>

          <Section className="glass card">
            <div className="card-head">
              <div>
                <h3>Awards</h3>
                <p>Published awards appear on the public page.</p>
              </div>
              <Award size={18} className="faint" />
            </div>
            {b.awards.length ? (
              <div className="list">
                <AnimatePresence>
                  {b.awards.map((a, i) => (
                    <motion.div key={a.id} className="list-row" initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: i * 0.06, type: 'spring', stiffness: 380, damping: 26 }}>
                      <span className="medal" data-type={a.type}>
                        <Medal size={16} />
                      </span>
                      <div className="grow">
                        <div className="title">{d.team(a.teamId)?.name}</div>
                        <div className="sub">{a.label}</div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <Empty icon={<Award />} title="No awards yet">
                Publish awards when the stages that decide them are complete.
              </Empty>
            )}
          </Section>
        </div>
      </div>

      <Sheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.releaseStatus === 'released' ? `Hide ${confirm?.name} marks?` : `Release ${confirm?.name} marks?`}
        subtitle={confirm?.releaseStatus === 'released' ? 'Participants will stop seeing these marks until you release them again.' : 'Participants, coordinators and the public page will see these marks straight away.'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                const s = confirm!
                setConfirm(null)
                const next = s.releaseStatus === 'released' ? 'hidden' : 'released'
                await island.run(data.setStageRelease(s.id, next), next === 'released' ? `${s.name} released` : `${s.name} hidden`, next === 'released' ? 'Participants can see their marks now.' : undefined)
              }}
            >
              {confirm?.releaseStatus === 'released' ? 'Hide marks' : 'Release marks'}
            </Button>
          </>
        }
      >
        {confirm && (() => {
          const c = coverage(confirm)
          const incomplete = c.done < c.of
          return (
            <>
              {incomplete && confirm.releaseStatus !== 'released' && (
                <Callout tone="amber">
                  Only {c.done} of {c.of} {confirm.kind === 'coding' ? 'teams have submitted' : 'evaluations are in'}. Teams without marks will show as pending.
                </Callout>
              )}
              <Callout tone="maroon">Releasing is recorded in the audit log with your name and the time.</Callout>
            </>
          )
        })()}
      </Sheet>
    </>
  )
}
