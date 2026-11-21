import { CircleAlert, CircleCheck, CodeXml, Gavel, GripVertical, Plus, Save, Trash2, Undo2 } from 'lucide-react'
import { AnimatePresence, motion, Reorder } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import { validateCriteria } from '../../domain/scoring'
import type { EvaluationCriterion, ScoringMethod, Stage } from '../../domain/types'
import { cx } from '../../lib/cx'
import { fmtDate, fmtTime } from '../../lib/format'
import { Badge, Callout, PageHeader, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Segmented, Switch } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'
import { StageBadge } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

const METHOD_LABEL: Record<ScoringMethod, string> = {
  average: 'Average of all judges',
  chief_only: 'Chief judge only',
  chief_weighted: 'Chief judge weighted',
}

const toLocal = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const fromLocal = (v: string) => new Date(v).toISOString()

export function Stages() {
  const { d } = usePortal()
  const [selected, setSelected] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [pendingSwitch, setPendingSwitch] = useState<string | null>(null)
  const island = useIsland()
  const [adding, setAdding] = useState(false)
  if (!d) return <PageSkeleton />
  const stages = d.b.stages
  const current = stages.find((s) => s.id === selected) ?? stages[0]

  const addStage = async () => {
    setAdding(true)
    const last = stages[stages.length - 1]
    const opens = new Date(Date.now() + 30 * 86400000)
    opens.setHours(9, 0, 0, 0)
    const s = await island.run(
      data.saveStage({
        competitionId: d.b.competition.id,
        name: 'New stage',
        kind: 'judged',
        order: (last?.order ?? 0) + 1,
        opensAt: opens.toISOString(),
        closesAt: new Date(opens.getTime() + 8 * 3600000).toISOString(),
        maxTotal: 20,
        countsToFinal: true,
        finalistsOnly: false,
        scoringMethod: 'average',
        chiefWeight: 50,
        releaseStatus: 'hidden',
      }),
      'Stage added',
      'Give it a name, a window and criteria.',
    )
    if (s) setSelected(s.id)
    setAdding(false)
  }

  return (
    <>
      <PageHeader
        eyebrow="Rounds and scoring"
        title="Stages and scoring"
        actions={
          <Button variant="primary" icon={<Plus />} onClick={() => (dirty ? setPendingSwitch(NEW) : addStage())} loading={adding}>
            Add stage
          </Button>
        }
      >
        Build any round format. Every maximum, criterion, weight and scoring method is yours to set. Nothing is fixed.
      </PageHeader>

      <div className="stages-layout">
        <Section className="glass card stage-list">
          {stages.map((s) => (
            <button key={s.id} className={cx('stage-pick', s.id === current?.id && 'is-on')} onClick={() => (dirty && s.id !== current?.id ? setPendingSwitch(s.id) : setSelected(s.id))}>
              {s.id === current?.id && <motion.span layoutId="stage-pick" className="stage-pick-bg" transition={spring.pill} />}
              <span className="stage-pick-icon">{s.kind === 'coding' ? <CodeXml size={17} /> : <Gavel size={17} />}</span>
              <span className="grow">
                <strong>{s.name}</strong>
                <span className="stage-pick-meta">
                  <small>
                    Out of {s.maxTotal}, {fmtDate(s.opensAt)}
                  </small>
                  <StageBadge d={d} stage={s} />
                </span>
              </span>
            </button>
          ))}
        </Section>
        <AnimatePresence mode="wait">
          {current && (
            <motion.div key={current.id} initial={{ opacity: 0, x: 16, filter: 'blur(6px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -10, filter: 'blur(4px)' }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              <StageEditor d={d} stage={current} onDirty={setDirty} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Sheet
        open={!!pendingSwitch}
        onClose={() => setPendingSwitch(null)}
        title="Discard your changes?"
        subtitle={`You have unsaved changes to ${current?.name ?? 'this stage'}.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingSwitch(null)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const target = pendingSwitch
                setPendingSwitch(null)
                setDirty(false)
                if (target === NEW) addStage()
                else setSelected(target)
              }}
            >
              Discard changes
            </Button>
          </>
        }
      >
        <p className="muted">Save the stage first if you want to keep them. Discarded changes are not written to the audit log.</p>
      </Sheet>
    </>
  )
}

const NEW = '__new__'

function StageEditor({ d, stage, onDirty }: { d: Derived; stage: Stage; onDirty: (dirty: boolean) => void }) {
  const island = useIsland()
  const [s, setS] = useState(stage)
  const [crit, setCrit] = useState<EvaluationCriterion[]>(() => d.b.criteria.filter((c) => c.stageId === stage.id))
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    setS(stage)
    setCrit(d.b.criteria.filter((c) => c.stageId === stage.id))
  }, [stage, d.b.criteria])

  const original = useMemo(() => d.b.criteria.filter((c) => c.stageId === stage.id), [d.b.criteria, stage.id])
  const dirty = JSON.stringify(s) !== JSON.stringify(stage) || JSON.stringify(crit) !== JSON.stringify(original)
  useEffect(() => onDirty(dirty), [dirty, onDirty])
  // Reloading or closing the tab with unsaved edits asks first.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const discard = () => {
    setS(stage)
    setCrit(original)
  }
  const issues = useMemo(() => (s.kind === 'judged' ? validateCriteria(crit) : []), [crit, s.kind])
  const weightSum = crit.reduce((a, c) => a + (Number(c.weight) || 0), 0)
  const hasMarks = d.b.evaluations.some((e) => d.b.assignments.find((a) => a.id === e.assignmentId)?.stageId === stage.id)
  const questions = d.b.questions.filter((q) => q.stageId === stage.id)
  const set = <K extends keyof Stage>(k: K, v: Stage[K]) => setS((x) => ({ ...x, [k]: v }))
  const setC = (id: string, patch: Partial<EvaluationCriterion>) => setCrit((xs) => xs.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const save = async () => {
    if (issues.some((i) => i.level === 'error')) return
    setSaving(true)
    await island.run(
      (async () => {
        await data.saveStage(s)
        if (s.kind === 'judged') await data.saveCriteria(s.id, crit.map(({ stageId: _drop, ...c }) => (void _drop, c)))
      })(),
      `${s.name} saved`,
    )
    setSaving(false)
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="glass card">
        <div className="card-head">
          <div>
            <h3>Stage details</h3>
            <p>
              Window {fmtDate(s.opensAt)} {fmtTime(s.opensAt)} to {fmtDate(s.closesAt)} {fmtTime(s.closesAt)}
            </p>
          </div>
          <Segmented
            label="Stage type"
            value={s.kind}
            onChange={(v) => set('kind', v)}
            options={[
              { value: 'judged', label: <><Gavel size={14} /> Judged</> },
              { value: 'coding', label: <><CodeXml size={14} /> Coding</> },
            ]}
          />
        </div>
        <div className="form-grid">
          <label className="field span-2">
            <span>Name</span>
            <input className="input" value={s.name} onChange={(e) => set('name', e.target.value)} />
          </label>
          <label className="field">
            <span>Opens</span>
            <input className="input" type="datetime-local" value={toLocal(s.opensAt)} onChange={(e) => e.target.value && set('opensAt', fromLocal(e.target.value))} />
          </label>
          <label className="field">
            <span>Closes</span>
            <input className="input" type="datetime-local" value={toLocal(s.closesAt)} onChange={(e) => e.target.value && set('closesAt', fromLocal(e.target.value))} />
          </label>
          <label className="field">
            <span>Stage maximum</span>
            <input className="input" type="number" min={1} value={s.maxTotal} onChange={(e) => set('maxTotal', Math.max(1, Number(e.target.value)))} />
            <small>What a perfect score in this stage is worth.</small>
          </label>
          <div className="field">
            <span>Counts towards</span>
            <div className="toggle-row">
              <Switch checked={s.countsToFinal} onChange={(v) => set('countsToFinal', v)} label="Counts to final" />
              <span>The competition total</span>
            </div>
            <div className="toggle-row">
              <Switch checked={s.finalistsOnly} onChange={(v) => set('finalistsOnly', v)} label="Finalists only" />
              <span>Finalists only (a finale)</span>
            </div>
          </div>
        </div>
      </section>

      {s.kind === 'judged' ? (
        <>
          <section className="glass card">
            <div className="card-head">
              <div>
                <h3>Scoring method</h3>
                <p>How several judges’ marks become one stage score.</p>
              </div>
            </div>
            <div className="method-grid">
              {(Object.keys(METHOD_LABEL) as ScoringMethod[]).map((m) => (
                <button key={m} className={cx('method', s.scoringMethod === m && 'is-on')} onClick={() => set('scoringMethod', m)}>
                  {s.scoringMethod === m && <motion.span layoutId={`method-${stage.id}`} className="method-bg" transition={spring.pill} />}
                  <strong>{METHOD_LABEL[m]}</strong>
                  <small>{m === 'average' ? 'Every judge counts the same.' : m === 'chief_only' ? 'Other judges advise, the chief decides.' : 'The chief carries a set share.'}</small>
                </button>
              ))}
            </div>
            <AnimatePresence>
              {s.scoringMethod === 'chief_weighted' && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                  <div className="field" style={{ marginTop: 16 }}>
                    <span>
                      Chief judge share: <strong className="tabular">{s.chiefWeight}%</strong>, other judges {100 - s.chiefWeight}%
                    </span>
                    <input className="range" type="range" min={0} max={100} step={5} value={s.chiefWeight} style={{ ['--p' as string]: `${s.chiefWeight}%` }} onChange={(e) => set('chiefWeight', Number(e.target.value))} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <section className="glass card">
            <div className="card-head">
              <div>
                <h3>Criteria</h3>
                <p>Drag to reorder. Weights must add up to 100%.</p>
              </div>
              <Button
                size="sm"
                variant="soft"
                icon={<Plus />}
                onClick={() => setCrit((xs) => [...xs, { id: `new${Date.now()}`, stageId: s.id, name: '', description: '', weight: Math.max(0, 100 - weightSum), maxMark: 10, order: xs.length }])}
              >
                Add criterion
              </Button>
            </div>

            <div className="weight-bar" aria-hidden="true">
              {crit.map((c, i) => (
                <motion.i key={c.id} layout title={c.name} style={{ flexGrow: Math.max(Number(c.weight) || 0, 0), background: `hsl(${350 - i * 28} 55% ${52 + (i % 2) * 8}%)` }} transition={spring.ui} />
              ))}
              {weightSum < 100 && <motion.i layout className="weight-gap" style={{ flexGrow: 100 - weightSum }} transition={spring.ui} />}
            </div>
            <div className="row" style={{ justifyContent: 'space-between', margin: '8px 0 14px', fontSize: 13 }}>
              <span className="muted">Weights</span>
              <span className={weightSum === 100 ? 'weight-ok' : 'weight-bad'}>
                {weightSum === 100 ? <CircleCheck size={14} /> : <CircleAlert size={14} />} {weightSum}% of 100%
              </span>
            </div>

            <Reorder.Group axis="y" values={crit} onReorder={setCrit} className="crit-list">
              <AnimatePresence initial={false}>
                {crit.map((c) => (
                  <Reorder.Item key={c.id} value={c} className="crit-row" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring.ui} whileDrag={{ scale: 1.02, boxShadow: '0 20px 40px -16px rgba(61,10,20,.35)' }}>
                    <span className="crit-grip" aria-hidden="true">
                      <GripVertical size={16} />
                    </span>
                    <div className="crit-fields">
                      <input className="input" placeholder="Criterion name" value={c.name} onChange={(e) => setC(c.id, { name: e.target.value })} aria-label="Criterion name" />
                      <input className="input crit-desc" placeholder="What judges look for" value={c.description} onChange={(e) => setC(c.id, { description: e.target.value })} aria-label="Description" />
                      <label className="crit-num">
                        <input className="input" type="number" min={0} max={100} value={c.weight} onChange={(e) => setC(c.id, { weight: Number(e.target.value) })} aria-label="Weight in percent" />
                        <span>%</span>
                      </label>
                      <label className="crit-num">
                        <span>out of</span>
                        <input className="input" type="number" min={1} value={c.maxMark} onChange={(e) => setC(c.id, { maxMark: Number(e.target.value) })} aria-label="Maximum mark" />
                      </label>
                    </div>
                    <button className="btn btn--ghost btn--icon btn--sm" aria-label={`Remove ${c.name || 'criterion'}`} onClick={() => setCrit((xs) => xs.filter((x) => x.id !== c.id))}>
                      <Trash2 />
                    </button>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>

            {hasMarks && (
              <div style={{ marginTop: 14 }}>
                <Callout tone="amber" icon={<CircleAlert />}>
                  Judges have already marked this stage. Changing criteria now changes how existing marks add up, and the change is written to the audit log.
                </Callout>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="glass card">
          <div className="card-head">
            <div>
              <h3>Coding questions</h3>
              <p>Only registered teams can open the round. Code runs in a sandbox against hidden test cases and is marked automatically.</p>
            </div>
          </div>
          <div className="list">
            {questions.map((q) => (
              <div key={q.id} className="list-row">
                <span className="tile-icon">
                  <CodeXml />
                </span>
                <div className="grow">
                  <div className="title">{q.title}</div>
                  <div className="sub">{q.prompt}</div>
                </div>
                {q.practice ? <Badge tone="blue">Practice</Badge> : <Badge tone="maroon">{q.points} points</Badge>}
                <Badge>{q.testCases.filter((t) => t.hidden).length} hidden tests</Badge>
              </div>
            ))}
            {!questions.length && <p className="muted">No questions yet.</p>}
          </div>
        </section>
      )}

      <motion.div className="save-bar glass" data-dirty={dirty || undefined} animate={{ y: 0, opacity: 1 }} initial={{ y: 20, opacity: 0 }} transition={spring.sheet}>
        <div className="grow">
          {issues.length ? (
            <span className="weight-bad">
              <CircleAlert size={15} /> {issues[0].message}
            </span>
          ) : dirty ? (
            <span className="row" style={{ gap: 8 }}>
              <span className="dirty-dot" /> <strong>Unsaved changes</strong>
              <span className="muted">to {s.name || 'this stage'}</span>
            </span>
          ) : (
            <span className="muted">
              Saved. A perfect score here is worth <strong className="tabular">{s.maxTotal}</strong> points{s.countsToFinal ? ' towards the competition total' : ''}.
            </span>
          )}
        </div>
        <AnimatePresence>
          {dirty && (
            <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={spring.ui}>
              <Button variant="ghost" icon={<Undo2 />} onClick={discard}>
                Discard
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
        <Button variant="primary" icon={<Save />} onClick={save} loading={saving} disabled={!dirty || issues.some((i) => i.level === 'error')}>
          Save stage
        </Button>
      </motion.div>
    </div>
  )
}
