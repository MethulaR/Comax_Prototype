import type { Derived } from '../../domain/derive'
import type { ID, JudgeAssignment, Stage } from '../../domain/types'

export type QueueState = 'todo' | 'draft' | 'ready' | 'done'

export interface QueueItem {
  a: JudgeAssignment
  stage: Stage
  state: QueueState
  filled: number
  of: number
}

/** The judge's teams in open stages, in a stable order (stage, then team name) for stepping through. */
export function judgeQueue(d: Derived): QueueItem[] {
  const open = d.b.stages.filter((s) => s.kind === 'judged' && d.stageState(s) === 'open')
  return d.b.assignments
    .filter((a) => open.some((s) => s.id === a.stageId))
    .map((a) => {
      const stage = d.stage(a.stageId)!
      const crit = d.b.criteria.filter((c) => c.stageId === stage.id)
      const e = d.evalFor(a.id)
      const filled = e ? crit.filter((c) => e.scores[c.id] != null).length : 0
      const state: QueueState = !e ? 'todo' : e.status !== 'draft' ? 'done' : filled === crit.length ? 'ready' : 'draft'
      return { a, stage, state, filled, of: crit.length }
    })
    .sort((x, y) => x.stage.order - y.stage.order || (d.team(x.a.teamId)?.name ?? '').replace(/^Team /, '').localeCompare((d.team(y.a.teamId)?.name ?? '').replace(/^Team /, '')))
}

/** The next team still to finish after the given one, wrapping round. Drafts count as unfinished. */
export function nextUnfinished(items: QueueItem[], afterId?: ID): QueueItem | undefined {
  const i = items.findIndex((x) => x.a.id === afterId)
  const rotated = i >= 0 ? [...items.slice(i + 1), ...items.slice(0, i)] : items
  return rotated.find((x) => x.state !== 'done')
}
