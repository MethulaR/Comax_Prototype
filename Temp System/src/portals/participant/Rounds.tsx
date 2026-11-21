import { CodeXml, ExternalLink, FlaskConical, Gavel, Lock, Upload } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { data } from '../../data'
import type { Participant, Stage } from '../../domain/types'
import { fmtDate, fmtTime, num, relTime } from '../../lib/format'
import { Badge, Empty, PageHeader } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { Glass } from '../../ui/Glass'
import { useIsland } from '../../ui/Island'
import { rise } from '../../ui/motion'
import { Sheet } from '../../ui/Sheet'
import { StageBadge } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { myTeam, roundProgress } from './myTeam'
import { RoundSteps } from './RoundSteps'

export function Rounds() {
  const { d, me } = usePortal()
  const island = useIsland()
  const [submitFor, setSubmitFor] = useState<Stage | null>(null)
  const [form, setForm] = useState({ title: '', summary: '', link: '' })
  const [busy, setBusy] = useState(false)
  if (!d) return <PageSkeleton />
  const p = me as Participant
  const team = myTeam(d, p.id)
  if (!team) return <Empty icon={<Lock />} title="Rounds open to registered teams only" />
  const { b } = d
  const s = d.standing(team.id)

  return (
    <>
      <PageHeader eyebrow={team.name} title="Rounds">
        Each round has its own window. Coding rounds run here, in the browser, and only registered teams can open them.
      </PageHeader>

      <div className="rounds-grid">
        {b.stages.map((st, i) => {
          const state = d.stageState(st)
          const project = b.projects.find((x) => x.stageId === st.id && x.teamId === team.id)
          const subs = b.submissions.filter((x) => x.stageId === st.id && x.teamId === team.id && x.isFinal)
          const graded = b.questions.filter((q) => q.stageId === st.id && !q.practice)
          const practice = b.questions.filter((q) => q.stageId === st.id && q.practice)
          const finalistBlocked = st.finalistsOnly && !s?.isFinalist
          return (
            <Glass as={motion.article} key={st.id} variants={rise} className="card round-card" data-state={state}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="tile-icon">{st.kind === 'coding' ? <CodeXml /> : <Gavel />}</span>
                <StageBadge d={d} stage={st} />
              </div>
              <div>
                <span className="eyebrow">Round {i + 1}</span>
                <h3 style={{ fontSize: 19, marginTop: 4 }}>{st.name}</h3>
                <p className="faint" style={{ fontSize: 13, marginTop: 4 }}>
                  {fmtDate(st.opensAt)} {fmtTime(st.opensAt)} to {fmtDate(st.closesAt)} {fmtTime(st.closesAt)}
                </p>
              </div>

              {!finalistBlocked && state !== 'upcoming' && <RoundSteps progress={roundProgress(d, st, team.id)} />}

              {st.releaseStatus === 'released' && (
                <div className="round-score">
                  <span className="faint">Your mark</span>
                  <strong className="tabular">
                    {num(s?.stageScores[st.id])}
                    <span className="faint"> / {st.maxTotal}</span>
                  </strong>
                </div>
              )}

              {st.kind === 'coding' ? (
                <div className="stack" style={{ gap: 8 }}>
                  {subs.length > 0 && (
                    <div className="list">
                      {graded.map((q) => {
                        const sub = subs.find((x) => x.questionId === q.id)
                        return (
                          <div key={q.id} className="list-row" style={{ padding: '8px 4px' }}>
                            <span className="grow">{q.title}</span>
                            {sub ? (
                              <Badge tone={sub.passed === sub.total ? 'green' : 'amber'}>
                                {sub.passed}/{sub.total} tests
                              </Badge>
                            ) : (
                              <Badge>Not submitted</Badge>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  <div className="row wrap">
                    {state === 'open' && (
                      <Link to={`/p/rounds/${st.id}/code`} className="btn btn--primary">
                        <CodeXml size={16} /> Open coding round
                      </Link>
                    )}
                    {practice.length > 0 && (
                      <Link to={`/p/rounds/${st.id}/code?practice=1`} className="btn btn--soft">
                        <FlaskConical size={16} /> Practice ({practice.length})
                      </Link>
                    )}
                  </div>
                </div>
              ) : finalistBlocked ? (
                <p className="faint" style={{ fontSize: 13.5 }}>
                  For finalists only. Finalists are announced after the earlier rounds.
                </p>
              ) : (
                <div className="stack" style={{ gap: 10 }}>
                  {project ? (
                    <a className="list-row is-interactive" href={project.link} target="_blank" rel="noreferrer" style={{ padding: 10, background: 'var(--fill)' }}>
                      <div className="grow">
                        <div className="title">{project.title}</div>
                        <div className="sub">Submitted {relTime(project.submittedAt)}</div>
                      </div>
                      <ExternalLink size={15} className="faint" />
                    </a>
                  ) : (
                    <p className="faint" style={{ fontSize: 13.5 }}>
                      {state === 'closed' ? 'Nothing was submitted.' : 'No submission yet.'}
                    </p>
                  )}
                  {state !== 'closed' && (
                    <Button
                      variant={project ? 'glass' : 'primary'}
                      icon={<Upload />}
                      onClick={() => {
                        setForm(project ? { title: project.title, summary: project.summary, link: project.link } : { title: '', summary: '', link: '' })
                        setSubmitFor(st)
                      }}
                    >
                      {project ? 'Replace submission' : 'Submit project'}
                    </Button>
                  )}
                </div>
              )}
            </Glass>
          )
        })}
      </div>

      <Sheet
        open={!!submitFor}
        onClose={() => setSubmitFor(null)}
        title={`Submit for ${submitFor?.name ?? ''}`}
        subtitle={submitFor ? `You can replace it until ${fmtDate(submitFor.closesAt)}, ${fmtTime(submitFor.closesAt)}.` : ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSubmitFor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busy}
              disabled={!form.title.trim() || !/^https?:\/\//.test(form.link)}
              onClick={async () => {
                setBusy(true)
                const ok = await island.run(data.submitProject({ stageId: submitFor!.id, teamId: team.id, ...form }), 'Project submitted', 'Your judges can see it now.')
                setBusy(false)
                if (ok !== undefined) setSubmitFor(null)
              }}
            >
              Submit
            </Button>
          </>
        }
      >
        <label className="field">
          <span>Project title</span>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="field">
          <span>Short summary</span>
          <textarea className="textarea" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="The problem, who it affects and what you built." />
        </label>
        <label className="field">
          <span>Link</span>
          <input className="input" type="url" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://" />
          <small>A shared folder, repository or video. File upload comes with the live database.</small>
        </label>
      </Sheet>
    </>
  )
}
