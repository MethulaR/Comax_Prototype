import { ArrowLeft, CircleCheck, CircleX, EyeOff, FlaskConical, LoaderCircle, Lock, Play, RotateCcw, Send, Timer } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CodeEditor } from '../../coding/CodeEditor'
import { runTests, type RunResult } from '../../coding/sandbox'
import { data } from '../../data'
import type { Participant } from '../../domain/types'
import { cx } from '../../lib/cx'
import { Badge, Callout, Empty } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Countdown } from '../judge/Queue'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { myTeam } from './myTeam'

export function CodingRound() {
  const { stageId } = useParams()
  const [params] = useSearchParams()
  const practice = params.get('practice') === '1'
  const { d, me } = usePortal()
  const island = useIsland()
  const [qId, setQId] = useState<string | null>(null)
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [confirmReset, setConfirmReset] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [running, setRunning] = useState<'run' | 'submit' | null>(null)

  const stage = d?.stage(stageId)
  const questions = d && stage ? d.b.questions.filter((q) => q.stageId === stage.id && q.practice === practice) : []
  const q = questions.find((x) => x.id === qId) ?? questions[0]

  useEffect(() => setResult(null), [q?.id])

  if (!d) return <PageSkeleton />
  const p = me as Participant
  const team = myTeam(d, p.id)
  if (!stage || stage.kind !== 'coding') return <Empty icon={<Lock />} title="Not a coding round" />
  if (!team) return <Empty icon={<Lock />} title="Only registered teams can open this round" />
  const open = d.stageState(stage) === 'open'
  if (!practice && !open) return <Empty icon={<Lock />} title="This round is not open" action={<Link className="btn btn--glass" to="/p/rounds">Back to rounds</Link>}>It opens and closes on the organizer’s schedule.</Empty>
  if (!q) return <Empty icon={<FlaskConical />} title="No questions yet" />

  const draftKey = `comax.code.${team.id}.${q.id}`
  const code = codes[q.id] ?? readDraft(draftKey) ?? q.starter
  const setCode = (v: string) => {
    setCodes((c) => ({ ...c, [q.id]: v }))
    try {
      if (v === q.starter) localStorage.removeItem(draftKey)
      else localStorage.setItem(draftKey, v)
    } catch {
      /* storage blocked: keep it in memory */
    }
  }
  const visible = q.testCases.filter((t) => !t.hidden)

  const run = async (submit: boolean) => {
    setRunning(submit ? 'submit' : 'run')
    const r = await runTests(code, submit ? q.testCases : visible)
    setResult(r)
    setRunning(null)
    if (submit && !practice) {
      await island.run(
        data.submitCode({ stageId: stage.id, teamId: team.id, questionId: q.id, language: 'javascript', sourceCode: code, passed: r.passed, total: r.total, runtimeMs: r.runtimeMs, isFinal: true }),
        `Submitted: ${r.passed} of ${r.total} tests passed`,
        'Your latest submission is the one that counts.',
      )
    } else if (submit) {
      r.passed === r.total ? island.success('All tests passed', 'Nice work. Try the next one.') : island.info(`${r.passed} of ${r.total} tests passed`)
    }
  }

  return (
    <div className="coding">
      <div className="coding-top">
        <Link to="/p/rounds" className="btn btn--ghost btn--sm">
          <ArrowLeft size={15} /> Rounds
        </Link>
        <div className="row" style={{ gap: 10 }}>
          {practice ? (
            <Badge tone="blue" icon={<FlaskConical />}>
              Practice, not marked
            </Badge>
          ) : (
            <>
              <Badge tone="maroon" icon={<Timer />}>
                Closes in
              </Badge>
              <Countdown to={stage.closesAt} />
            </>
          )}
        </div>
      </div>

      <div className="coding-grid">
        <aside className="glass card coding-q">
          <div className="q-tabs">
            {questions.map((x, i) => {
              const sub = d.b.submissions.find((s) => s.questionId === x.id && s.teamId === team.id && s.isFinal)
              return (
                <button key={x.id} className={cx('q-tab', x.id === q.id && 'is-on')} onClick={() => setQId(x.id)}>
                  {x.id === q.id && <motion.span layoutId="q-tab" className="q-tab-bg" transition={spring.pill} />}
                  <span>{i + 1}</span>
                  {sub && sub.passed === sub.total && <CircleCheck size={13} style={{ color: 'var(--green)' }} />}
                </button>
              )
            })}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={q.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
                <h2 style={{ fontSize: 22 }}>{q.title}</h2>
                {!practice && <Badge tone="maroon">{q.points} points</Badge>}
              </div>
              <p style={{ marginTop: 10, lineHeight: 1.6 }}>{q.prompt}</p>
              <div className="eyebrow" style={{ margin: '18px 0 8px' }}>
                Examples
              </div>
              {visible.map((t) => (
                <div key={t.id} className="example">
                  <div>
                    <small>Input</small>
                    <code>{JSON.stringify(t.input)}</code>
                  </div>
                  <div>
                    <small>Expected</small>
                    <code>{JSON.stringify(t.expected)}</code>
                  </div>
                </div>
              ))}
              <p className="faint row" style={{ fontSize: 12.5, marginTop: 12, gap: 6 }}>
                <EyeOff size={13} /> {q.testCases.length - visible.length} hidden tests run when you submit.
              </p>
            </motion.div>
          </AnimatePresence>
        </aside>

        <section className="coding-main">
          <CodeEditor value={code} onChange={setCode} onRun={() => !running && run(false)} onSubmit={() => !running && run(true)} />
          <div className="coding-actions">
            <span className="faint row wrap" style={{ fontSize: 12.5, gap: 8 }}>
              <span>
                Define <code>solve</code>. Drafts stay on this device.
              </span>
              <span className="row" style={{ gap: 4 }}>
                <span className="kbd">⌘</span>
                <span className="kbd">↵</span> run
              </span>
            </span>
            <div className="row">
              <Button
                variant="ghost"
                icon={<RotateCcw />}
                disabled={code === q.starter}
                onClick={() => {
                  if (confirmReset) {
                    setCode(q.starter)
                    setConfirmReset(false)
                  } else {
                    setConfirmReset(true)
                    setTimeout(() => setConfirmReset(false), 3000)
                  }
                }}
              >
                {confirmReset ? 'Click again to reset' : 'Reset'}
              </Button>
              <Button icon={running === 'run' ? <LoaderCircle className="spin" /> : <Play />} disabled={!!running} onClick={() => run(false)}>
                Run examples
              </Button>
              <Button variant="primary" icon={<Send />} loading={running === 'submit'} disabled={!!running} onClick={() => run(true)}>
                Submit
              </Button>
            </div>
          </div>
          <AnimatePresence>
            {result && (
              <motion.div className="glass card results-panel" initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={spring.sheet}>
                {result.error ? (
                  <Callout tone="red" icon={<CircleX />}>
                    {result.error}
                  </Callout>
                ) : (
                  <>
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                      <strong>
                        {result.passed} of {result.total} passed
                      </strong>
                      <span className="faint tabular" style={{ fontSize: 12.5 }}>
                        {result.runtimeMs} ms
                      </span>
                    </div>
                    <div className="test-dots">
                      {result.results.map((r, i) => (
                        <motion.span key={r.id} className={r.pass ? 't-pass' : 't-fail'} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring.island, delay: i * 0.05 }} title={r.hidden ? 'Hidden test' : `Got ${r.got ?? r.error}`}>
                          {r.pass ? <CircleCheck size={14} /> : <CircleX size={14} />}
                          {r.hidden ? 'Hidden' : `Test ${i + 1}`}
                        </motion.span>
                      ))}
                    </div>
                    {result.results
                      .filter((r) => !r.pass && !r.hidden)
                      .slice(0, 2)
                      .map((r) => (
                        <p key={r.id} className="mono faint" style={{ marginTop: 10, fontSize: 12.5 }}>
                          Expected {r.expected}, got {r.error ? `an error: ${r.error}` : r.got}
                        </p>
                      ))}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  )
}

function readDraft(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
