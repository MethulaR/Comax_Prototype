import type { CompetitionBundle } from '../data/source'
import { computeStandings, type Standing } from './scoring'
import type { Category, Evaluation, ID, Institution, Judge, Participant, Session, Stage, Team } from './types'

export interface Derived {
  b: CompetitionBundle
  team: (id: ID) => Team | undefined
  inst: (id: ID) => Institution | undefined
  person: (id: ID) => Participant | undefined
  judge: (id: ID) => Judge | undefined
  cat: (id?: ID) => Category | undefined
  stage: (id?: ID) => Stage | undefined
  session: (id: ID) => Session | undefined
  members: (teamId: ID, includeLeft?: boolean) => Participant[]
  evalFor: (assignmentId: ID) => Evaluation | undefined
  standings: Standing[]
  standing: (teamId: ID) => Standing | undefined
  /** The stage whose window is open now, else the next one, else the last one. */
  currentStage?: Stage
  stageState: (s: Stage) => 'upcoming' | 'open' | 'closed'
}

export function derive(b: CompetitionBundle): Derived {
  const idx = <T extends { id: ID }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]))
  const teams = idx(b.teams)
  const insts = idx(b.institutions)
  const people = idx(b.participants)
  const judges = idx(b.judges)
  const cats = idx(b.categories)
  const stages = idx(b.stages)
  const sessions = idx(b.sessions)
  const evals = new Map(b.evaluations.map((e) => [e.assignmentId, e]))
  const now = Date.now()
  const stageState = (s: Stage) => (now < +new Date(s.opensAt) ? 'upcoming' : now > +new Date(s.closesAt) ? 'closed' : 'open')

  const standings = computeStandings({
    stages: b.stages,
    criteria: b.criteria,
    questions: b.questions,
    teams: b.teams,
    judges: b.judges,
    assignments: b.assignments,
    evaluations: b.evaluations,
    submissions: b.submissions,
    finalistsPerCategory: b.competition.finalistsPerCategory,
  })
  const standingBy = new Map(standings.map((s) => [s.teamId, s]))

  return {
    b,
    team: (id) => teams.get(id),
    inst: (id) => insts.get(id),
    person: (id) => people.get(id),
    judge: (id) => judges.get(id),
    cat: (id) => (id ? cats.get(id) : undefined),
    stage: (id) => (id ? stages.get(id) : undefined),
    session: (id) => sessions.get(id),
    members: (teamId, includeLeft = false) =>
      b.memberships
        .filter((m) => m.teamId === teamId && (includeLeft || !m.leftOn))
        .sort((x, y) => Number(y.isLead) - Number(x.isLead))
        .map((m) => people.get(m.participantId))
        .filter((p): p is Participant => !!p),
    evalFor: (a) => evals.get(a),
    standings,
    standing: (id) => standingBy.get(id),
    currentStage: b.stages.find((s) => stageState(s) === 'open') ?? b.stages.find((s) => stageState(s) === 'upcoming') ?? b.stages[b.stages.length - 1],
    stageState,
  }
}
