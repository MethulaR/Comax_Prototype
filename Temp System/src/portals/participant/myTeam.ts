import type { Derived } from '../../domain/derive'
import type { ID, Session, Stage, Team } from '../../domain/types'

/** The signed in participant's current team, if any. */
export function myTeam(d: Derived, personId: ID) {
  const m = d.b.memberships.find((x) => x.participantId === personId && !x.leftOn)
  return m ? d.team(m.teamId) : undefined
}

/**
 * The sessions this team should go to. When a round runs on several days in different cities,
 * only the day in the team's own city counts. If no day matches the city, every day is kept.
 */
export function mySessions(d: Derived, team: Team): Session[] {
  return sessionsForInstitution(d, team.institutionId)
}

/** Same rule for a whole institution: round days in its own city, plus every shared session. */
export function sessionsForInstitution(d: Derived, institutionId: ID): Session[] {
  const city = d.inst(institutionId)?.city
  const cityOf = (s: Session) => d.b.venues.find((v) => v.id === s.venueId)?.city
  return d.b.sessions.filter((s) => {
    if (!s.stageId) return true
    const sameStage = d.b.sessions.filter((x) => x.stageId === s.stageId)
    if (sameStage.length < 2) return true
    const local = sameStage.filter((x) => cityOf(x) === city)
    return local.length ? local.includes(s) : true
  })
}

export interface RoundStep {
  label: string
  done: boolean
}

/** Where a team stands in one round: taken part, marked, released. */
export function roundProgress(d: Derived, stage: Stage, teamId: ID): { steps: RoundStep[]; current: number; note: string } {
  const state = d.stageState(stage)
  const took =
    stage.kind === 'coding'
      ? d.b.submissions.some((x) => x.stageId === stage.id && x.teamId === teamId)
      : d.b.projects.some((x) => x.stageId === stage.id && x.teamId === teamId)
  const closed = state === 'closed'
  const released = stage.releaseStatus === 'released'
  const steps: RoundStep[] = [
    { label: stage.kind === 'coding' ? 'Code submitted' : 'Project submitted', done: took },
    { label: stage.kind === 'coding' ? 'Marked automatically' : 'Judged', done: closed && took },
    { label: 'Marks released', done: released && took },
  ]
  const current = steps.findIndex((s) => !s.done)
  const note =
    state === 'upcoming'
      ? 'Not open yet'
      : !took && closed
        ? 'Nothing was submitted'
        : !took
          ? 'Waiting for your submission'
          : !closed
            ? stage.kind === 'coding'
              ? 'You can still improve your code'
              : 'Judges are marking now'
            : !released
              ? 'Marked. Waiting for organizers to release'
              : 'Marks released'
  return { steps, current: state === 'upcoming' ? -1 : current === -1 ? steps.length : current, note }
}
