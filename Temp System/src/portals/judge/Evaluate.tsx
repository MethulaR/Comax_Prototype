import { ArrowLeft, Check, ChevronLeft, ChevronRight, CircleAlert, Cloud, Crown, ExternalLink, GitCompareArrows, LoaderCircle, Lock, Minus, Plus, Send } from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { data } from '../../data'
import { evaluationTotal } from '../../domain/scoring'
import type { EvaluationCriterion } from '../../domain/types'
import { cx } from '../../lib/cx'
import { fmtTime, fullName, num, relTime } from '../../lib/format'
import { Avatar, Badge, Callout, Empty, PageHeader, Ring, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Sheet } from '../../ui/Sheet'
import { CatChip } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'
import { judgeQueue, nextUnfinished } from './queueModel'

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

export function Evaluate() {
  const { assignmentId } = useParams()
  const { d } = usePortal()
  const island = useIsland()
  const navigate = useNavigate()
  const a = d?.b.assignments.find((x) => x.id === assignmentId)
  const existing = a ? d?.evalFor(a.id) : undefined
  const [scores, setScores] = useState<Record<string, number>>({})
  const [comment, setComment] = useState('')
  const [best, setBest] = useState<string | undefined>()
  const [busy, setBusy] = useState<'submit' | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<{ id: string; draft: { scores: Record<string, number>; comment: string; bestParticipantId?: string } } | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [correcting, setCorrecting] = useState<EvaluationCriterion | null>(null)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  useEffect(() => {
    if (a && loadedFor !== a.id && d) {
      setScores(existing?.scores ?? {})
      setComment(existing?.comment ?? '')
      setBest(existing?.bestParticipantId)
      setLoadedFor(a.id)
      setSaveState('idle')
      setSavedAt(existing?.status === 'draft' ? existing.updatedAt : null)
    }
  }, [a, existing, loadedFor, d])

  /** Writes the queued draft now. Used by the debounce, and when leaving a team. */
  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const job = pending.current
    pending.current = null
    if (!job) return
    setSaveState('saving')
    try {
      await data.saveEvaluation(job.id, job.draft, false)
      setSaveState('saved')
      setSavedAt(new Date().toISOString())
    } catch {
      setSaveState('error')
    }
  }, [])

  // Leaving the team (or the page) saves whatever is waiting.
  useEffect(() => () => void flush(), [assignmentId, flush])

  /** Every edit queues a draft save a moment after the judge stops changing things. */
  const queueSave = (patch: Partial<{ scores: Record<string, number>; comment: string; best: string | undefined }>) => {
    if (!a) return
    const draft = { scores: patch.scores ?? scores, comment: patch.comment ?? comment, bestParticipantId: 'best' in patch ? patch.best : best }
    pending.current = { id: a.id, draft }
    setSaveState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 900)
  }
  const setScore = (id: string, v: number) => {
    const next = { ...scores, [id]: v }
    setScores(next)
    queueSave({ scores: next })
  }

  const stage = d?.stage(a?.stageId)
  const crit = useMemo(() => (d && stage ? d.b.criteria.filter((c) => c.stageId === stage.id) : []), [d, stage])
  if (!d) return <PageSkeleton />
  if (!a || !stage) return <Empty icon={<Lock />} title="This team is not assigned to you" action={<Link to="/j" className="btn btn--glass">Back to your queue</Link>} />

  const team = d.team(a.teamId)!
  const members = d.members(team.id)
  const project = d.b.projects.find((p) => p.teamId === team.id && p.stageId === stage.id)
  const locked = !!existing && existing.status !== 'draft'
  const windowOpen = d.stageState(stage) === 'open'
  const readOnly = locked || !windowOpen
  const total = evaluationTotal(stage, crit, scores)
  const filled = crit.filter((c) => scores[c.id] != null).length
  const myCorrections = d.b.corrections.filter((c) => c.evaluationId === existing?.id)

  const queue = judgeQueue(d)
  const pos = queue.findIndex((x) => x.a.id === a.id)
  const prev = pos > 0 ? queue[pos - 1] : undefined
  const nextItem = pos >= 0 && pos < queue.length - 1 ? queue[pos + 1] : undefined
  const after = nextUnfinished(queue, a.id)

  const submit = async () => {
    clearTimeout(timer.current)
    pending.current = null
    setBusy('submit')
    const ok = await island.run(
      data.saveEvaluation(a.id, { scores, comment, bestParticipantId: best }, true),
      `Marks for ${team.name} submitted`,
      after ? `Next up: ${d.team(after.a.teamId)?.name}` : 'That was your last team. Thank you.',
    )
    setBusy(null)
    if (ok !== undefined) navigate(after ? `/j/evaluate/${after.a.id}` : '/j')
  }

  return (
    <>
      <div className="eval-nav">
        <Link to="/j" className="btn btn--ghost btn--sm">
          <ArrowLeft size={15} /> Your queue
        </Link>
        {pos >= 0 && (
          <div className="eval-stepper">
            <Link to={prev ? `/j/evaluate/${prev.a.id}` : '#'} aria-disabled={!prev} className="btn btn--glass btn--icon btn--sm" aria-label="Previous team" onClick={(e) => !prev && e.preventDefault()}>
              <ChevronLeft />
            </Link>
            <span className="tabular">
              Team {pos + 1} of {queue.length}
            </span>
            <Link to={nextItem ? `/j/evaluate/${nextItem.a.id}` : '#'} aria-disabled={!nextItem} className="btn btn--glass btn--icon btn--sm" aria-label="Next team" onClick={(e) => !nextItem && e.preventDefault()}>
              <ChevronRight />
            </Link>
          </div>
        )}
      </div>
      <PageHeader eyebrow={stage.name} title={team.name}>
        <span className="row wrap" style={{ gap: 8 }}>
          <CatChip cat={d.cat(team.allocatedCategoryId)} />
          {locked ? (
            <Badge tone="green" icon={<Lock />}>
              Submitted {existing?.submittedAt ? relTime(existing.submittedAt) : ''}
            </Badge>
          ) : (
            <SaveIndicator state={saveState} at={savedAt} started={!!existing || saveState !== 'idle'} />
          )}
        </span>
      </PageHeader>

      <div className="eval-layout">
        <div className="stack" style={{ gap: 14 }}>
          {project && (
            <Section className="glass card">
              <div className="row wrap" style={{ justifyContent: 'space-between' }}>
                <div>
                  <span className="eyebrow">Submission</span>
                  <h3 style={{ fontSize: 17, marginTop: 4 }}>{project.title}</h3>
                  <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
                    {project.summary}
                  </p>
                </div>
                <a className="btn btn--glass btn--sm" href={project.link} target="_blank" rel="noreferrer">
                  Open <ExternalLink size={14} />
                </a>
              </div>
            </Section>
          )}
          {locked && existing && (
            <div className="locked-banner">
              <span className="locked-icon">
                <Lock size={18} />
              </span>
              <div style={{ flex: 1 }}>
                <strong>Submitted and locked</strong>
                <p>
                  {existing.submittedAt ? `Sent ${relTime(existing.submittedAt)}. ` : ''}Your total is {num(total)} of {stage.maxTotal}. To change a mark, use Request correction on that criterion.
                </p>
              </div>
            </div>
          )}
          {!windowOpen && !locked && (
            <Callout tone="amber">The judging window for this stage is closed, so these marks cannot change.</Callout>
          )}
          {crit.map((c, i) => (
            <CriterionCard
              key={c.id}
              c={c}
              index={i}
              value={scores[c.id]}
              readOnly={readOnly}
              stageMax={stage.maxTotal}
              onChange={(v) => setScore(c.id, v)}
              onCorrect={locked ? () => setCorrecting(c) : undefined}
              pending={myCorrections.find((x) => x.criterionId === c.id && x.status === 'pending')?.to}
            />
          ))}
        </div>

        <div className="eval-side">
          <Section className="glass card">
            <div className="row" style={{ gap: 18 }}>
              <Ring value={total} max={stage.maxTotal} size={104} stroke={9}>
                <span style={{ display: 'grid', justifyItems: 'center', lineHeight: 1.1 }}>
                  <AnimatedNumber value={total} />
                  <small className="faint" style={{ fontSize: 11, fontWeight: 500 }}>
                    of {stage.maxTotal}
                  </small>
                </span>
              </Ring>
              <div style={{ display: 'grid', gap: 4 }}>
                <strong>Your total</strong>
                <span className="faint tabular" style={{ fontSize: 13 }}>
                  {filled} of {crit.length} criteria marked
                </span>
                <span className="faint" style={{ fontSize: 12.5 }}>
                  Weighted by the organizer’s criteria.
                </span>
              </div>
            </div>
            <div className="mini-breakdown">
              {crit.map((c) => {
                const v = scores[c.id]
                const part = v == null ? 0 : (v / c.maxMark) * c.weight
                return (
                  <div key={c.id} className="mini-row">
                    <span>{c.name}</span>
                    <span className="bar" style={{ flex: 1 }}>
                      <motion.i animate={{ scaleX: part / c.weight || 0 }} initial={false} transition={spring.ui} />
                    </span>
                    <span className="tabular faint">{c.weight}%</span>
                  </div>
                )
              })}
            </div>
          </Section>

          <Section className="glass card">
            <div className="eyebrow" style={{ marginBottom: 10 }}>
              Best participant
            </div>
            <div className="best-grid">
              {members.map((m) => (
                <button key={m.id} className={cx('best', best === m.id && 'is-on')} disabled={readOnly} onClick={() => {
                    const v = best === m.id ? undefined : m.id
                    setBest(v)
                    queueSave({ best: v })
                  }} aria-pressed={best === m.id}>
                  {best === m.id && <motion.span layoutId="best-ring" className="best-ring" transition={spring.pill} />}
                  <Avatar person={m} size={40} />
                  <span>{m.firstName}</span>
                  {best === m.id && <Crown size={14} className="best-crown" />}
                </button>
              ))}
            </div>
            <label className="field" style={{ marginTop: 14 }}>
              <span>Feedback for the team</span>
              <textarea className="textarea" value={comment} disabled={readOnly} onChange={(e) => {
                  setComment(e.target.value)
                  queueSave({ comment: e.target.value })
                }} placeholder="What went well, and what to improve." />
            </label>
            {!readOnly && (
              <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
                <span className="faint" style={{ fontSize: 12.5 }}>
                  {filled < crit.length ? `${crit.length - filled} criteria left to mark` : 'Everything is marked'}
                </span>
                <Button variant="primary" icon={<Send />} disabled={filled < crit.length} onClick={() => setConfirm(true)}>
                  Submit
                </Button>
              </div>
            )}
            {locked && (
              <p className="faint" style={{ fontSize: 12.5, marginTop: 12 }}>
                Submitted marks are locked. Use the correction button on a criterion to ask the organizer for a change.
              </p>
            )}
          </Section>
        </div>
      </div>

      {!readOnly && (
        <div className="eval-dock glass glass--strong">
          <Ring value={total} max={stage.maxTotal} size={44} stroke={5}>
            <span style={{ fontSize: 11 }}>{Math.round(total)}</span>
          </Ring>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong className="tabular">
              {num(total)} <span className="faint">/ {stage.maxTotal}</span>
            </strong>
            <div className="faint" style={{ fontSize: 12 }}>
              {filled} of {crit.length} marked
            </div>
          </div>
          <Button variant="primary" icon={<Send />} disabled={filled < crit.length} onClick={() => setConfirm(true)}>
            Submit
          </Button>
        </div>
      )}

      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Submit marks for ${team.name}?`}
        subtitle="After this, changes need a correction approved by an organizer."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
            <Button
              variant="primary"
              icon={<Lock />}
              loading={busy === 'submit'}
              onClick={() => {
                setConfirm(false)
                submit()
              }}
            >
              Submit and lock
            </Button>
          </>
        }
      >
        <div className="list">
          {crit.map((c) => (
            <div key={c.id} className="list-row">
              <span className="grow">{c.name}</span>
              <strong className="tabular">
                {scores[c.id]} <span className="faint">/ {c.maxMark}</span>
              </strong>
            </div>
          ))}
          <div className="list-row">
            <strong className="grow">Total</strong>
            <strong className="tabular" style={{ fontSize: 18 }}>
              {num(total)} <span className="faint">/ {stage.maxTotal}</span>
            </strong>
          </div>
        </div>
        {best && <p className="muted">Best participant: {fullName(d.person(best))}</p>}
      </Sheet>

      <CorrectionSheet
        c={correcting}
        current={correcting ? (existing?.scores[correcting.id] ?? 0) : 0}
        onClose={() => setCorrecting(null)}
        onSend={async (to, reason) => {
          const c = correcting!
          setCorrecting(null)
          await island.run(data.requestCorrection(existing!.id, c.id, to, reason), 'Correction requested', 'An organizer will review it.')
        }}
      />
    </>
  )
}

function SaveIndicator({ state, at, started }: { state: SaveState; at: string | null; started: boolean }) {
  const view =
    state === 'saving'
      ? { key: 'saving', tone: 'neutral' as const, icon: <LoaderCircle className="spin" />, text: 'Saving draft' }
      : state === 'error'
        ? { key: 'error', tone: 'red' as const, icon: <CircleAlert />, text: 'Not saved, check your connection' }
        : at
          ? { key: `saved${at}`, tone: 'green' as const, icon: state === 'saved' ? <Check /> : <Cloud />, text: `Draft saved ${fmtTime(at)}` }
          : { key: 'new', tone: 'neutral' as const, icon: undefined, text: started ? 'Draft' : 'Not started' }
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={view.key} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }} style={{ display: 'inline-flex' }}>
        <Badge tone={view.tone} icon={view.icon}>
          {view.text}
        </Badge>
      </motion.span>
    </AnimatePresence>
  )
}

function AnimatedNumber({ value }: { value: number }) {
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => (Math.round(v * 10) / 10).toString())
  useEffect(() => {
    const c = animate(mv, value, { type: 'spring', stiffness: 200, damping: 26 })
    return () => c.stop()
  }, [value, mv])
  return <motion.strong style={{ fontSize: 26, fontFamily: 'var(--font-display)', letterSpacing: '-0.04em' }}>{text}</motion.strong>
}

function CriterionCard({
  c,
  index,
  value,
  readOnly,
  stageMax,
  onChange,
  onCorrect,
  pending,
}: {
  c: EvaluationCriterion
  index: number
  value?: number
  readOnly: boolean
  stageMax: number
  onChange: (v: number) => void
  onCorrect?: () => void
  pending?: number
}) {
  const step = c.maxMark <= 10 ? 0.5 : 1
  const v = value ?? 0
  const p = (v / c.maxMark) * 100
  const contributes = value == null ? null : ((value / c.maxMark) * c.weight * stageMax) / 100
  const set = (n: number) => onChange(Math.min(c.maxMark, Math.max(0, Math.round(n / step) * step)))
  return (
    <motion.section className={cx('glass card crit-card', value == null && 'is-empty')} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.sheet, delay: 0.05 * index }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="row" style={{ gap: 8 }}>
            <h3 style={{ fontSize: 16 }}>{c.name}</h3>
            <Badge tone="maroon">{c.weight}%</Badge>
          </div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            {c.description}
          </p>
        </div>
        <div className="crit-score">
          <motion.strong key={String(value)} initial={{ y: -6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={spring.ui}>
            {value == null ? '·' : num(value)}
          </motion.strong>
          <span className="faint">/ {c.maxMark}</span>
        </div>
      </div>
      <div className="row" style={{ gap: 10, marginTop: 10 }}>
        <button className="btn btn--glass btn--icon btn--sm" disabled={readOnly} onClick={() => set(v - step)} aria-label={`Lower ${c.name}`}>
          <Minus />
        </button>
        <input
          className="range"
          type="range"
          min={0}
          max={c.maxMark}
          step={step}
          value={v}
          disabled={readOnly}
          style={{ ['--p' as string]: `${p}%`, flex: 1 }}
          onChange={(e) => set(Number(e.target.value))}
          aria-label={`${c.name}, out of ${c.maxMark}`}
        />
        <button className="btn btn--glass btn--icon btn--sm" disabled={readOnly} onClick={() => set(v + step)} aria-label={`Raise ${c.name}`}>
          <Plus />
        </button>
      </div>
      <div className="range-scale" aria-hidden="true">
        {[0, c.maxMark / 4, c.maxMark / 2, (c.maxMark * 3) / 4, c.maxMark].map((t) => (
          <button key={t} type="button" tabIndex={-1} disabled={readOnly} className={value != null && value >= t ? 'is-on' : undefined} onClick={() => set(t)}>
            {num(t)}
          </button>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 6, fontSize: 12.5 }}>
        <span className="faint">{contributes == null ? 'Not marked yet' : `Adds ${num(contributes)} to the stage total`}</span>
        {pending != null ? (
          <Badge tone="amber" icon={<GitCompareArrows />}>
            Correction to {pending} waiting
          </Badge>
        ) : (
          onCorrect && (
            <button className="btn btn--ghost btn--sm" onClick={onCorrect}>
              <GitCompareArrows size={14} /> Request correction
            </button>
          )
        )}
      </div>
    </motion.section>
  )
}

function CorrectionSheet({ c, current, onClose, onSend }: { c: EvaluationCriterion | null; current: number; onClose: () => void; onSend: (to: number, reason: string) => void }) {
  const [to, setTo] = useState(current)
  const [reason, setReason] = useState('')
  useEffect(() => {
    setTo(current)
    setReason('')
  }, [c, current])
  return (
    <Sheet
      open={!!c}
      onClose={onClose}
      title={`Correct ${c?.name ?? ''}`}
      subtitle="An organizer approves every change. Who asked, when and why is kept in the audit log."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!reason.trim() || to === current} onClick={() => onSend(to, reason.trim())}>
            Send request
          </Button>
        </>
      }
    >
      <div className="row" style={{ gap: 14 }}>
        <div className="field" style={{ flex: 1 }}>
          <span>Current mark</span>
          <input className="input" value={current} disabled />
        </div>
        <label className="field" style={{ flex: 1 }}>
          <span>Correct mark</span>
          <input className="input" type="number" min={0} max={c?.maxMark} step={0.5} value={to} onChange={(e) => setTo(Math.min(c?.maxMark ?? 10, Math.max(0, Number(e.target.value))))} />
        </label>
      </div>
      <label className="field">
        <span>Why</span>
        <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: I missed the appendix with the user interviews." />
      </label>
    </Sheet>
  )
}
