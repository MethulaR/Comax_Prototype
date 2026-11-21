/**
 * Scoring, ranking and finalists. Pure functions with no data source behind them, so the mock
 * adapter, the Supabase adapter and the tests all share one implementation.
 *
 * Nothing here assumes a marking scheme. A stage's maximum, its criteria, their weights and
 * maximum marks, and the scoring method all come from organizer configuration.
 */
import type {
  CodeSubmission,
  CodingQuestion,
  Evaluation,
  EvaluationCriterion,
  ID,
  Judge,
  JudgeAssignment,
  Stage,
  Team,
} from './types'

export const round1 = (n: number) => Math.round(n * 10) / 10

/** Weighted total of one evaluation, scaled to the stage maximum. */
export function evaluationTotal(stage: Pick<Stage, 'maxTotal'>, criteria: EvaluationCriterion[], scores: Record<ID, number>): number {
  const weightSum = criteria.reduce((s, c) => s + c.weight, 0)
  if (!criteria.length || weightSum <= 0) return 0
  const fraction = criteria.reduce((s, c) => {
    const raw = scores[c.id] ?? 0
    const clamped = Math.min(Math.max(raw, 0), c.maxMark)
    return s + (c.maxMark > 0 ? (clamped / c.maxMark) * c.weight : 0)
  }, 0)
  return (fraction / weightSum) * stage.maxTotal
}

export interface CriteriaIssue {
  level: 'error' | 'warning'
  message: string
}

/** Checks an organizer's criteria before a stage opens. */
export function validateCriteria(criteria: EvaluationCriterion[]): CriteriaIssue[] {
  const issues: CriteriaIssue[] = []
  if (!criteria.length) issues.push({ level: 'error', message: 'Add at least one criterion.' })
  const sum = criteria.reduce((s, c) => s + c.weight, 0)
  if (criteria.length && Math.abs(sum - 100) > 0.01) issues.push({ level: 'error', message: `Weights add up to ${round1(sum)}%. They need to add up to 100%.` })
  for (const c of criteria) {
    if (!c.name.trim()) issues.push({ level: 'error', message: 'Every criterion needs a name.' })
    if (c.maxMark <= 0) issues.push({ level: 'error', message: `${c.name || 'A criterion'} needs a maximum mark above zero.` })
  }
  return issues
}

export interface JudgedInput {
  evaluation: Evaluation
  isChief: boolean
}

const counted = (e: Evaluation) => e.status === 'submitted' || e.status === 'locked'

/** One team's score for a judged stage, using the stage's scoring method. Null when nothing is in yet. */
export function judgedStageScore(stage: Stage, criteria: EvaluationCriterion[], inputs: JudgedInput[]): number | null {
  const done = inputs.filter((i) => counted(i.evaluation))
  if (!done.length) return null
  const totals = done.map((i) => ({ chief: i.isChief, total: evaluationTotal(stage, criteria, i.evaluation.scores) }))
  const chief = totals.filter((t) => t.chief)
  const others = totals.filter((t) => !t.chief)
  const mean = (xs: { total: number }[]) => xs.reduce((s, x) => s + x.total, 0) / xs.length

  switch (stage.scoringMethod) {
    case 'average':
      return mean(totals)
    case 'chief_only':
      return chief.length ? mean(chief) : null
    case 'chief_weighted': {
      if (!chief.length) return mean(others)
      if (!others.length) return mean(chief)
      const w = Math.min(Math.max(stage.chiefWeight, 0), 100) / 100
      return mean(chief) * w + mean(others) * (1 - w)
    }
  }
}

/** One team's score for a coding stage: best final submission per question, scaled to the stage maximum. */
export function codingStageScore(
  stage: Stage,
  questions: CodingQuestion[],
  submissions: CodeSubmission[],
): { score: number | null; runtimeMs: number } {
  const graded = questions.filter((q) => !q.practice)
  const pointSum = graded.reduce((s, q) => s + q.points, 0)
  if (!graded.length || pointSum <= 0) return { score: null, runtimeMs: 0 }
  let earned = 0
  let runtime = 0
  let any = false
  for (const q of graded) {
    const subs = submissions.filter((s) => s.questionId === q.id)
    if (!subs.length) continue
    any = true
    const finals = subs.filter((s) => s.isFinal)
    const pool = finals.length ? finals : subs
    const best = pool.reduce((a, b) => (b.passed / b.total > a.passed / a.total ? b : a))
    earned += best.total ? (best.passed / best.total) * q.points : 0
    runtime += best.runtimeMs
  }
  if (!any) return { score: null, runtimeMs: 0 }
  return { score: (earned / pointSum) * stage.maxTotal, runtimeMs: runtime }
}

export interface ScoringSnapshot {
  stages: Stage[]
  criteria: EvaluationCriterion[]
  questions: CodingQuestion[]
  teams: Team[]
  judges: Pick<Judge, 'id' | 'isChief'>[]
  assignments: JudgeAssignment[]
  evaluations: Evaluation[]
  submissions: CodeSubmission[]
  finalistsPerCategory: number
}

export interface Standing {
  teamId: ID
  categoryId?: ID
  stageScores: Record<ID, number | null>
  /** Sum of qualifying stages (counts to final, not finalists only). */
  total: number
  /** Sum of finalists only stages. */
  finaleTotal: number
  rank: number
  categoryRank: number
  isFinalist: boolean
  runtimeMs: number
}

/** Standard competition ranking: equal values share a rank and the next rank is skipped. */
export function rankBy<T>(rows: T[], value: (r: T) => number, tieBreak?: (r: T) => number): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => value(b) - value(a) || (tieBreak ? tieBreak(a) - tieBreak(b) : 0))
  let lastV = Number.NaN
  let lastT = Number.NaN
  let lastRank = 0
  return sorted.map((r, i) => {
    const v = round1(value(r))
    const t = tieBreak ? tieBreak(r) : 0
    const rank = v === lastV && t === lastT ? lastRank : i + 1
    lastV = v
    lastT = t
    lastRank = rank
    return { ...r, rank }
  })
}

export function computeStandings(snap: ScoringSnapshot): Standing[] {
  const chiefById = new Map(snap.judges.map((j) => [j.id, j.isChief]))
  const evalByAssignment = new Map(snap.evaluations.map((e) => [e.assignmentId, e]))

  const rows = snap.teams.map((team) => {
    const stageScores: Record<ID, number | null> = {}
    let total = 0
    let finaleTotal = 0
    let runtimeMs = 0
    for (const stage of snap.stages) {
      let score: number | null
      if (stage.kind === 'coding') {
        const r = codingStageScore(
          stage,
          snap.questions.filter((q) => q.stageId === stage.id),
          snap.submissions.filter((s) => s.stageId === stage.id && s.teamId === team.id),
        )
        score = r.score
        runtimeMs += r.runtimeMs
      } else {
        const inputs: JudgedInput[] = snap.assignments
          .filter((a) => a.stageId === stage.id && a.teamId === team.id)
          .flatMap((a) => {
            const e = evalByAssignment.get(a.id)
            return e ? [{ evaluation: e, isChief: chiefById.get(a.judgeId) ?? false }] : []
          })
        score = judgedStageScore(stage, snap.criteria.filter((c) => c.stageId === stage.id), inputs)
      }
      stageScores[stage.id] = score == null ? null : round1(score)
      if (score != null && stage.countsToFinal) {
        if (stage.finalistsOnly) finaleTotal += score
        else total += score
      }
    }
    return { teamId: team.id, categoryId: team.allocatedCategoryId, stageScores, total: round1(total), finaleTotal: round1(finaleTotal), runtimeMs }
  })

  const overall = rankBy(rows, (r) => r.total, (r) => r.runtimeMs)
  const byCategory = new Map<string, typeof overall>()
  for (const r of overall) {
    const key = r.categoryId ?? 'none'
    byCategory.set(key, [...(byCategory.get(key) ?? []), r])
  }
  const categoryRank = new Map<ID, number>()
  for (const list of byCategory.values()) {
    rankBy(list, (r) => r.total, (r) => r.runtimeMs).forEach((r) => categoryRank.set(r.teamId, r.rank))
  }
  return overall.map((r) => {
    const cr = categoryRank.get(r.teamId) ?? 0
    return { ...r, categoryRank: cr, isFinalist: !!r.categoryId && r.total > 0 && cr <= snap.finalistsPerCategory }
  })
}

/** Allocates teams to categories by preference order within caps. Earlier registrations go first. */
export function allocateCategories(teams: Team[], caps: Record<ID, number>): Record<ID, ID | undefined> {
  const used: Record<ID, number> = {}
  const out: Record<ID, ID | undefined> = {}
  const ordered = [...teams].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  for (const t of ordered) {
    const pick = t.preferences.find((c) => (used[c] ?? 0) < (caps[c] ?? 0))
    out[t.id] = pick
    if (pick) used[pick] = (used[pick] ?? 0) + 1
  }
  return out
}
