/**
 * In browser data source. Behaves like the real backend will:
 *  - each read is scoped to the signed in role, the way Row Level Security will scope it
 *  - each write checks the role, rejects what the role may not do, and writes the audit log
 * State lives in localStorage so the demo survives reloads. "Reset demo data" reseeds it.
 */
import { allocateCategories, computeStandings, validateCriteria } from '../../domain/scoring'
import type { AnyPerson, AuditEntry, Award, Evaluation, ID, Role } from '../../domain/types'
import type { CompetitionBundle, DataSource, DemoAccount, SignedIn } from '../source'
import { SEED_VERSION, seed, type MockDB } from './seed'

const KEY = 'comax.mock.db'
const SESSION_KEY = 'comax.mock.session'

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const nowIso = () => new Date().toISOString()

function load(): MockDB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const db = JSON.parse(raw) as MockDB
      if (db.version === SEED_VERSION) return db
    }
  } catch {
    /* storage blocked or corrupt: fall through to a fresh seed */
  }
  return seed()
}

export function createMockSource(): DataSource {
  let db = load()
  const listeners = new Set<() => void>()

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch {
      /* private mode: keep it in memory */
    }
  }
  const emit = () => listeners.forEach((l) => l())
  save()

  const people = (): AnyPerson[] => [...db.organizers, ...db.judges, ...db.coordinators, ...db.participants]
  const personById = (id: ID) => people().find((p) => p.id === id)

  const sessionPersonId = () => {
    try {
      return localStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  }
  const me = (): SignedIn | null => {
    const pid = sessionPersonId()
    if (!pid) return null
    const person = personById(pid)
    const user = db.users.find((u) => u.personId === pid)
    return person && user ? { person, user } : null
  }
  const need = (...roles: Role[]) => {
    const s = me()
    if (!s) throw new Error('Please sign in again.')
    if (!roles.includes(s.person.role)) throw new Error('Your role cannot do that.')
    return s.person
  }

  /** The team must belong to this person: a member for participants, their institution for coordinators. */
  const ownsTeam = (person: AnyPerson, teamId: ID) => {
    const t = db.teams.find((x) => x.id === teamId)
    if (!t) return false
    if (person.role === 'participant') return db.memberships.some((m) => m.teamId === teamId && m.participantId === person.id && !m.leftOn)
    if (person.role === 'coordinator') return t.institutionId === (person as { institutionId: ID }).institutionId
    return person.role === 'organizer'
  }
  const isFinalist = (teamId: ID) => {
    const t = db.teams.find((x) => x.id === teamId)
    if (!t) return false
    const comp = db.competitions.find((c) => c.id === t.competitionId)!
    const stageIds = new Set(db.stages.filter((x) => x.competitionId === comp.id).map((x) => x.id))
    return computeStandings({
      stages: db.stages.filter((x) => stageIds.has(x.id)),
      criteria: db.criteria.filter((c) => stageIds.has(c.stageId)),
      questions: db.questions.filter((q) => stageIds.has(q.stageId)),
      teams: db.teams.filter((x) => x.competitionId === comp.id),
      judges: db.judges,
      assignments: db.assignments.filter((a) => stageIds.has(a.stageId)),
      evaluations: db.evaluations,
      submissions: db.submissions.filter((x) => stageIds.has(x.stageId)),
      finalistsPerCategory: comp.finalistsPerCategory,
    }).find((x) => x.teamId === teamId)?.isFinalist
  }
  /** A stage accepts work only inside its window, and a finale only from finalists. */
  const stageOpenFor = (stageId: ID, teamId: ID) => {
    const stage = db.stages.find((x) => x.id === stageId)
    if (!stage) throw new Error('Stage not found.')
    const now = Date.now()
    if (now < new Date(stage.opensAt).getTime()) throw new Error('This round has not opened yet.')
    if (now > new Date(stage.closesAt).getTime()) throw new Error('The deadline for this stage has passed.')
    if (stage.finalistsOnly && !isFinalist(teamId)) throw new Error('Only finalists take part in this round.')
    return stage
  }

  /** Which competition an audit entry belongs to, worked out from what it touched. */
  const competitionOf = (entity: string, entityId: ID): ID | undefined => {
    const viaStage = (stageId?: ID) => db.stages.find((x) => x.id === stageId)?.competitionId
    const viaAssignment = (assignmentId?: ID) => viaStage(db.assignments.find((x) => x.id === assignmentId)?.stageId)
    switch (entity) {
      case 'competition':
        return entityId
      case 'stage':
        return viaStage(entityId)
      case 'category':
        return db.categories.find((x) => x.id === entityId)?.competitionId
      case 'team':
        return db.teams.find((x) => x.id === entityId)?.competitionId
      case 'member_change':
        return db.teams.find((t) => t.id === db.memberChanges.find((x) => x.id === entityId)?.teamId)?.competitionId
      case 'judge_assignment':
        return viaAssignment(entityId)
      case 'evaluation':
        return viaAssignment(db.evaluations.find((x) => x.id === entityId)?.assignmentId)
      case 'mark_correction':
        return viaAssignment(db.evaluations.find((x) => x.id === db.corrections.find((c) => c.id === entityId)?.evaluationId)?.assignmentId)
      case 'similarity_flag':
        return viaStage(db.flags.find((x) => x.id === entityId)?.stageId)
      case 'project':
        return viaStage(db.projects.find((x) => x.id === entityId)?.stageId)
      case 'code_submission':
        return viaStage(db.submissions.find((x) => x.id === entityId)?.stageId)
      case 'attendance':
        return db.sessions.find((x) => x.id === entityId.split(':')[0])?.competitionId
      case 'announcement':
        return db.announcements.find((x) => x.id === entityId)?.competitionId
      default:
        return undefined
    }
  }

  const log = (action: string, entity: string, entityId: ID, extra: Partial<AuditEntry> = {}) => {
    const actor = me()?.person.id ?? 'system'
    db.audit.unshift({ id: uid('au'), at: nowIso(), actorId: actor, action, entity, entityId, competitionId: competitionOf(entity, entityId), ...extra })
  }
  /** Run a change, persist it, and tell every screen. */
  const write = async <T,>(fn: () => T): Promise<T> => {
    await delay(260 + Math.random() * 200)
    const out = fn()
    save()
    emit()
    return out
  }

  const releasedStageIds = (competitionId: ID) => new Set(db.stages.filter((s) => s.competitionId === competitionId && s.releaseStatus === 'released').map((s) => s.id))

  /** Row level scoping. Mirrors the policies the Supabase project will enforce. */
  function scopedBundle(competitionId: ID, asPublic = false): CompetitionBundle {
    const competition = db.competitions.find((c) => c.id === competitionId)
    if (!competition) throw new Error('Competition not found.')
    const byComp = <T extends { competitionId: ID }>(xs: T[]) => xs.filter((x) => x.competitionId === competitionId)
    const stages = byComp(db.stages).sort((a, b) => a.order - b.order)
    const stageIds = new Set(stages.map((s) => s.id))
    const teams = byComp(db.teams)
    const teamIds = new Set(teams.map((t) => t.id))
    const sessions = byComp(db.sessions).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    const assignments = db.assignments.filter((a) => stageIds.has(a.stageId))

    const full: CompetitionBundle = {
      competition,
      categories: byComp(db.categories),
      stages,
      criteria: db.criteria.filter((c) => stageIds.has(c.stageId)).sort((a, b) => a.order - b.order),
      questions: db.questions.filter((q) => stageIds.has(q.stageId)),
      sessions,
      venues: db.venues,
      institutions: db.institutions,
      teams,
      memberships: db.memberships.filter((m) => teamIds.has(m.teamId)),
      participants: db.participants,
      coordinators: db.coordinators,
      organizers: db.organizers.filter((o) => o.organizationId === competition.organizationId),
      judges: db.judges.filter((j) => j.organizationId === competition.organizationId),
      conflicts: db.conflicts,
      assignments,
      evaluations: db.evaluations.filter((e) => assignments.some((a) => a.id === e.assignmentId)),
      corrections: db.corrections.filter((c) => db.evaluations.some((e) => e.id === c.evaluationId && assignments.some((a) => a.id === e.assignmentId))),
      memberChanges: db.memberChanges.filter((m) => teamIds.has(m.teamId)),
      projects: db.projects.filter((p) => stageIds.has(p.stageId)),
      submissions: db.submissions.filter((s) => stageIds.has(s.stageId)),
      flags: db.flags.filter((f) => stageIds.has(f.stageId)),
      attendance: db.attendance.filter((a) => sessions.some((s) => s.id === a.sessionId)),
      awards: byComp(db.awards),
      announcements: byComp(db.announcements).sort((a, b) => b.at.localeCompare(a.at)),
    }

    const s = asPublic ? null : me()
    const role = s?.person.role
    if (role === 'organizer') return full

    const released = releasedStageIds(competitionId)
    // Contact emails for schools are for organizers and that school's own coordinator only.
    const hideContact = (i: (typeof full.institutions)[number], own?: ID) => (i.id === own ? i : { ...i, contactEmail: '' })
    const anonJudges = full.judges.map((j) => ({ ...j, firstName: 'Judge', lastName: '', email: '', expertise: '' }))
    const releasedAssignments = assignments.filter((a) => released.has(a.stageId))
    const releasedEvaluations = full.evaluations
      .filter((e) => releasedAssignments.some((a) => a.id === e.assignmentId))
      .map((e) => ({ ...e, comment: '' }))

    if (role === 'judge') {
      const judge = s!.person
      const mine = assignments.filter((a) => a.judgeId === judge.id)
      const myTeams = new Set(mine.map((a) => a.teamId))
      const isChief = (judge as { isChief?: boolean }).isChief
      // Chief judges review similarity flags, so they need the names of the teams involved.
      const flaggedTeams = new Set(
        isChief ? full.flags.flatMap((f) => full.submissions.filter((x) => x.id === f.submissionA || x.id === f.submissionB).map((x) => x.teamId)) : [],
      )
      return {
        ...full,
        institutions: full.institutions.filter((i) => i.status === 'verified').map((i) => hideContact(i)),
        teams: full.teams.filter((t) => myTeams.has(t.id) || flaggedTeams.has(t.id)),
        memberships: full.memberships.filter((m) => myTeams.has(m.teamId)),
        participants: full.participants
          .filter((p) => full.memberships.some((m) => m.participantId === p.id && myTeams.has(m.teamId)))
          .map((p) => ({ ...p, email: '' })),
        coordinators: [],
        organizers: [],
        judges: full.judges.filter((j) => j.id === judge.id),
        conflicts: full.conflicts.filter((c) => c.judgeId === judge.id),
        assignments: mine,
        evaluations: full.evaluations.filter((e) => mine.some((a) => a.id === e.assignmentId)),
        corrections: full.corrections.filter((c) => c.requestedBy === judge.id),
        memberChanges: [],
        projects: full.projects.filter((p) => myTeams.has(p.teamId)),
        submissions: isChief ? full.submissions : [],
        flags: isChief ? full.flags : [],
        attendance: [],
        awards: full.awards,
        announcements: full.announcements.filter((a) => a.audience !== 'participants'),
      }
    }

    // Participants, coordinators and the public see released results only.
    const myInstitution =
      role === 'coordinator' ? (s!.person as { institutionId: ID }).institutionId : role === 'participant' ? (s!.person as { institutionId: ID }).institutionId : undefined
    const myTeamIds = new Set(
      role === 'participant'
        ? full.memberships.filter((m) => m.participantId === s!.person.id).map((m) => m.teamId)
        : role === 'coordinator'
          ? full.teams.filter((t) => t.institutionId === myInstitution).map((t) => t.id)
          : [],
    )
    // Coordinators see everyone from their institution. A participant sees only their own team,
    // without teammates' email addresses.
    const visibleParticipants = full.participants
      .filter((p) => (role === 'coordinator' && p.institutionId === myInstitution) || full.memberships.some((m) => m.participantId === p.id && myTeamIds.has(m.teamId)))
      .map((p) => (role === 'coordinator' || p.id === s?.person.id ? p : { ...p, email: '' }))
    const publicNames = competition.publicShowsParticipantNames
    // When the organizer allows public names, only the name goes out. The other fields are
    // blanked to neutral values so nothing about a minor's details reaches the public.
    const namesOnly = (p: (typeof full.participants)[number]) => ({ ...p, email: '', grade: '', isMinor: false, guardianConsent: false })
    return {
      ...full,
      institutions: full.institutions.filter((i) => i.status === 'verified' || i.id === myInstitution).map((i) => hideContact(i, role === 'coordinator' ? myInstitution : undefined)),
      participants: publicNames ? [...visibleParticipants, ...full.participants.filter((p) => !visibleParticipants.some((v) => v.id === p.id)).map(namesOnly)] : visibleParticipants,
      memberships: full.memberships.filter((m) => publicNames || myTeamIds.has(m.teamId)),
      coordinators: full.coordinators.filter((c) => c.institutionId === myInstitution),
      organizers: [],
      judges: anonJudges,
      conflicts: [],
      assignments: releasedAssignments,
      // Feedback written for a team is visible to that team once the stage is released.
      evaluations: releasedEvaluations.map((e) => {
        const a = releasedAssignments.find((x) => x.id === e.assignmentId)
        return a && myTeamIds.has(a.teamId) ? { ...e, comment: full.evaluations.find((x) => x.id === e.id)?.comment ?? '' } : e
      }),
      corrections: [],
      memberChanges: full.memberChanges.filter((m) => myTeamIds.has(m.teamId)),
      projects: full.projects.filter((p) => myTeamIds.has(p.teamId)),
      submissions: full.submissions
        .filter((x) => released.has(x.stageId) || myTeamIds.has(x.teamId))
        .map((x) => (myTeamIds.has(x.teamId) ? x : { ...x, sourceCode: '' })),
      flags: [],
      attendance: full.attendance.filter((a) => visibleParticipants.some((p) => p.id === a.participantId)),
      announcements: full.announcements.filter((a) => a.audience !== 'judges'),
    }
  }

  const source: DataSource = {
    kind: 'mock',
    subscribe(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    },

    auth: {
      async current() {
        return me()
      },
      async demoAccounts(): Promise<DemoAccount[]> {
        const o = db.organizers[0]
        const chief = db.judges.find((j) => j.isChief)!
        const judge = db.judges.find((j) => j.id === 'per-j3')!
        const coord = db.coordinators[0]
        const part = db.participants[0]
        const inst = (id: ID) => db.institutions.find((i) => i.id === id)?.name ?? ''
        const team = db.teams.find((t) => db.memberships.some((m) => m.teamId === t.id && m.participantId === part.id))
        return [
          { personId: o.id, name: `${o.firstName} ${o.lastName}`, role: 'organizer', title: 'Organizer', detail: 'Runs the event committee' },
          { personId: chief.id, name: `${chief.firstName} ${chief.lastName}`, role: 'judge', title: 'Chief judge', detail: chief.expertise },
          { personId: judge.id, name: `${judge.firstName} ${judge.lastName}`, role: 'judge', title: 'Judge', detail: judge.expertise },
          { personId: part.id, name: `${part.firstName} ${part.lastName}`, role: 'participant', title: 'Participant', detail: team ? `${team.name}, ${inst(part.institutionId)}` : inst(part.institutionId) },
          // The teacher in charge signs in with the school account, into the Participant portal.
          { personId: coord.id, name: inst(coord.institutionId), role: 'coordinator', title: 'School account', detail: 'Teacher in charge. Teams, consent and member changes' },
        ]
      },
      async signInDemo(personId) {
        await delay(420)
        localStorage.setItem(SESSION_KEY, personId)
        const s = me()
        if (!s) throw new Error('That demo account no longer exists. Reset the demo data.')
        emit()
        return s
      },
      async signInWithPassword() {
        throw new Error('Password sign in needs the Supabase data source. In the demo, pick an account below.')
      },
      async signOut() {
        localStorage.removeItem(SESSION_KEY)
        emit()
      },
    },

    /** Only the competitions this person belongs to. Drafts stay with their organizers. */
    async listCompetitions() {
      await delay(120)
      const s = me()
      const role = s?.person.role
      const visible = db.competitions.filter((c) => {
        if (role === 'organizer') return c.organizationId === (s!.person as { organizationId: ID }).organizationId
        if (c.status === 'draft') return false
        const teams = db.teams.filter((t) => t.competitionId === c.id)
        if (role === 'participant') return teams.some((t) => db.memberships.some((m) => m.teamId === t.id && m.participantId === s!.person.id))
        if (role === 'coordinator') return teams.some((t) => t.institutionId === (s!.person as { institutionId: ID }).institutionId)
        if (role === 'judge') {
          const stages = new Set(db.stages.filter((x) => x.competitionId === c.id).map((x) => x.id))
          return db.assignments.some((a) => a.judgeId === s!.person.id && stages.has(a.stageId))
        }
        return true
      })
      return visible
    },
    async competitionBySlug(slug) {
      await delay(120)
      return db.competitions.find((c) => c.slug === slug) ?? null
    },
    async bundle(id) {
      await delay(180)
      return structuredClone(scopedBundle(id))
    },
    async publicBundle(id) {
      await delay(180)
      return structuredClone(scopedBundle(id, true))
    },
    async pastEditions() {
      await delay(120)
      return [...db.pastEditions]
    },
    async audit(competitionId) {
      need('organizer')
      await delay(150)
      return db.audit
        .filter((e) => {
          const c = e.competitionId ?? competitionOf(e.entity, e.entityId)
          return !c || c === competitionId
        })
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 200)
    },

    createCompetition(input) {
      const o = need('organizer') as { organizationId: ID }
      return write(() => {
        const id = uid('cmp')
        const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '')
        const comp = {
          id,
          organizationId: o.organizationId,
          name: input.name,
          slug,
          edition: input.edition,
          year: input.year,
          tagline: input.tagline,
          startDate: input.startDate,
          endDate: input.endDate,
          status: 'draft' as const,
          finalistsPerCategory: input.finalistsPerCategory,
          publicShowsParticipantNames: false,
        }
        db.competitions.push(comp)
        input.categories.forEach((c, i) => db.categories.push({ id: uid('cat'), competitionId: id, code: c.code, name: c.name, cap: c.cap, hue: [350, 160, 215, 38, 280, 100][i % 6] }))
        log('Created competition', 'competition', id, { after: { name: comp.name } })
        return comp
      })
    },
    updateCompetition(id, patch) {
      need('organizer')
      return write(() => {
        const c = db.competitions.find((x) => x.id === id)!
        const before = { ...c }
        Object.assign(c, patch)
        log('Updated competition', 'competition', id, { before: pickKeys(before, Object.keys(patch)), after: patch })
      })
    },
    saveCategory(cat) {
      need('organizer')
      return write(() => {
        if (cat.id) Object.assign(db.categories.find((c) => c.id === cat.id)!, cat)
        else db.categories.push({ ...cat, id: uid('cat') })
        log(cat.id ? 'Updated category' : 'Added category', 'category', cat.id ?? 'new', { after: cat, competitionId: cat.competitionId })
      })
    },
    saveStage(stage) {
      need('organizer')
      if (!stage.name.trim()) return Promise.reject(new Error('Give the stage a name.'))
      if (!(new Date(stage.closesAt).getTime() > new Date(stage.opensAt).getTime())) return Promise.reject(new Error('The stage has to close after it opens.'))
      if (!(stage.maxTotal > 0)) return Promise.reject(new Error('The stage maximum has to be above zero.'))
      if (stage.kind === 'judged' && !(stage.chiefWeight >= 0 && stage.chiefWeight <= 100)) return Promise.reject(new Error('The chief judge share has to be between 0% and 100%.'))
      return write(() => {
        if (stage.id) {
          const s = db.stages.find((x) => x.id === stage.id)!
          const before = { ...s }
          Object.assign(s, stage)
          log('Updated stage', 'stage', s.id, { before: pickKeys(before, Object.keys(stage)), after: stage })
          return s
        }
        const s = { ...stage, id: uid('stg') }
        db.stages.push(s)
        log('Added stage', 'stage', s.id, { after: { name: s.name, kind: s.kind } })
        return s
      })
    },
    saveCriteria(stageId, criteria) {
      need('organizer')
      const problems = validateCriteria(criteria.map((c) => ({ ...c, stageId })))
      if (problems.some((x) => x.level === 'error')) return Promise.reject(new Error(problems[0].message))
      return write(() => {
        const before = db.criteria.filter((c) => c.stageId === stageId)
        db.criteria = db.criteria.filter((c) => c.stageId !== stageId).concat(criteria.map((c, i) => ({ ...c, id: c.id || uid('cr'), stageId, order: i })))
        log('Saved criteria', 'stage', stageId, { before: before.map((c) => `${c.name} ${c.weight}%`), after: criteria.map((c) => `${c.name} ${c.weight}%`) })
      })
    },
    setStageRelease(stageId, status) {
      need('organizer')
      return write(() => {
        const s = db.stages.find((x) => x.id === stageId)!
        log(status === 'released' ? 'Released results' : 'Hid results', 'stage', stageId, { before: { releaseStatus: s.releaseStatus }, after: { releaseStatus: status } })
        s.releaseStatus = status
      })
    },

    verifyInstitution(id, status, reason) {
      need('organizer')
      return write(() => {
        const i = db.institutions.find((x) => x.id === id)!
        log(status === 'verified' ? 'Verified institution' : 'Rejected institution', 'institution', id, { before: { status: i.status }, after: { status }, reason })
        i.status = status
      })
    },
    allocateCategories(competitionId) {
      need('organizer')
      return write(() => {
        const teams = db.teams.filter((t) => t.competitionId === competitionId)
        const caps = Object.fromEntries(db.categories.filter((c) => c.competitionId === competitionId).map((c) => [c.id, c.cap]))
        const out = allocateCategories(teams, caps)
        let changed = 0
        for (const t of teams) {
          if (t.allocatedCategoryId !== out[t.id]) changed++
          t.allocatedCategoryId = out[t.id]
        }
        log('Ran category allocation', 'competition', competitionId, { after: { changed } })
        return changed
      })
    },
    setTeamCategory(teamId, categoryId) {
      need('organizer')
      return write(() => {
        const t = db.teams.find((x) => x.id === teamId)!
        log('Moved team to category', 'team', teamId, { before: { category: t.allocatedCategoryId }, after: { category: categoryId } })
        t.allocatedCategoryId = categoryId
      })
    },
    decideMemberChange(id, approve) {
      const o = need('organizer')
      return write(() => {
        const mc = db.memberChanges.find((x) => x.id === id)!
        if (mc.status !== 'pending') throw new Error('Already decided.')
        mc.status = approve ? 'approved' : 'rejected'
        mc.decidedBy = o.id
        if (approve) {
          const today = nowIso().slice(0, 10)
          const out = db.memberships.find((m) => m.teamId === mc.teamId && m.participantId === mc.outParticipantId && !m.leftOn)
          if (out) out.leftOn = today
          const team = db.teams.find((t) => t.id === mc.teamId)!
          const [fn, ...rest] = mc.inName.split(' ')
          const p = {
            id: uid('per-p'),
            role: 'participant' as const,
            firstName: fn,
            lastName: rest.join(' '),
            email: `${mc.inName.toLowerCase().replace(/\s+/g, '.')}@student.example`,
            institutionId: team.institutionId,
            grade: mc.inGrade,
            isMinor: true,
            guardianConsent: false,
          }
          db.participants.push(p)
          db.users.push({ id: `u-${p.id}`, personId: p.id, role: 'participant' })
          db.memberships.push({ id: uid('mb'), teamId: team.id, participantId: p.id, joinedOn: today, isLead: false })
        }
        log(approve ? 'Approved member change' : 'Rejected member change', 'member_change', id)
      })
    },

    assignJudge(judgeId, stageId, teamId) {
      need('organizer')
      return write(() => {
        const team = db.teams.find((t) => t.id === teamId)!
        if (db.conflicts.some((c) => c.judgeId === judgeId && c.institutionId === team.institutionId)) throw new Error('Conflict of interest: this judge is linked to the team’s institution.')
        if (db.assignments.some((a) => a.judgeId === judgeId && a.stageId === stageId && a.teamId === teamId)) throw new Error('Already assigned.')
        const a = { id: uid('as'), judgeId, stageId, teamId }
        db.assignments.push(a)
        log('Assigned judge', 'judge_assignment', a.id, { after: { judgeId, teamId } })
      })
    },
    unassignJudge(assignmentId) {
      need('organizer')
      return write(() => {
        if (db.evaluations.some((e) => e.assignmentId === assignmentId && e.status !== 'draft')) throw new Error('This judge already submitted marks. Use a mark correction instead.')
        log('Removed judge assignment', 'judge_assignment', assignmentId)
        db.assignments = db.assignments.filter((a) => a.id !== assignmentId)
        db.evaluations = db.evaluations.filter((e) => e.assignmentId !== assignmentId)
      })
    },
    autoAssign(stageId, perTeam) {
      need('organizer')
      return write(() => {
        const stage = db.stages.find((s) => s.id === stageId)!
        const judges = db.judges.filter((j) => j.organizationId === db.competitions.find((c) => c.id === stage.competitionId)!.organizationId)
        const load: Record<ID, number> = {}
        db.assignments.filter((a) => a.stageId === stageId).forEach((a) => (load[a.judgeId] = (load[a.judgeId] ?? 0) + 1))
        let added = 0
        for (const team of db.teams.filter((t) => t.competitionId === stage.competitionId)) {
          const have = db.assignments.filter((a) => a.stageId === stageId && a.teamId === team.id)
          const needChief = stage.scoringMethod !== 'average' && !have.some((a) => judges.find((j) => j.id === a.judgeId)?.isChief)
          let need = perTeam - have.length
          const free = judges
            .filter((j) => !have.some((a) => a.judgeId === j.id) && !db.conflicts.some((c) => c.judgeId === j.id && c.institutionId === team.institutionId))
            .sort((a, b) => (needChief ? Number(b.isChief) - Number(a.isChief) : 0) || (load[a.id] ?? 0) - (load[b.id] ?? 0))
          for (const j of free) {
            if (need <= 0) break
            db.assignments.push({ id: uid('as'), judgeId: j.id, stageId, teamId: team.id })
            load[j.id] = (load[j.id] ?? 0) + 1
            need--
            added++
          }
        }
        log('Auto assigned judges', 'stage', stageId, { after: { added, perTeam } })
        return added
      })
    },
    decideCorrection(id, approve) {
      const o = need('organizer')
      return write(() => {
        const c = db.corrections.find((x) => x.id === id)!
        if (c.status !== 'pending') throw new Error('Already decided.')
        c.status = approve ? 'approved' : 'rejected'
        c.decidedBy = o.id
        c.decidedAt = nowIso()
        if (approve) {
          const e = db.evaluations.find((x) => x.id === c.evaluationId)!
          e.scores[c.criterionId] = c.to
          e.updatedAt = nowIso()
        }
        log(approve ? 'Approved mark correction' : 'Rejected mark correction', 'mark_correction', id, { before: { mark: c.from }, after: { mark: approve ? c.to : c.from }, reason: c.reason })
      })
    },
    decideFlag(id, status) {
      const actor = need('organizer', 'judge')
      if (actor.role === 'judge' && !(actor as { isChief?: boolean }).isChief) return Promise.reject(new Error('Only chief judges review similarity flags.'))
      return write(() => {
        const f = db.flags.find((x) => x.id === id)
        if (!f) throw new Error('Flag not found.')
        log(status === 'confirmed' ? 'Confirmed similarity' : 'Cleared similarity flag', 'similarity_flag', id, { before: { status: f.status }, after: { status } })
        f.status = status
      })
    },
    publishAwards(competitionId) {
      need('organizer')
      return write(() => {
        const comp = db.competitions.find((c) => c.id === competitionId)!
        const stageIds = new Set(db.stages.filter((s) => s.competitionId === competitionId).map((s) => s.id))
        const standings = computeStandings({
          stages: db.stages.filter((s) => stageIds.has(s.id)),
          criteria: db.criteria.filter((c) => stageIds.has(c.stageId)),
          questions: db.questions.filter((q) => stageIds.has(q.stageId)),
          teams: db.teams.filter((t) => t.competitionId === competitionId),
          judges: db.judges,
          assignments: db.assignments.filter((a) => stageIds.has(a.stageId)),
          evaluations: db.evaluations,
          submissions: db.submissions.filter((s) => stageIds.has(s.stageId)),
          finalistsPerCategory: comp.finalistsPerCategory,
        })
        db.awards = db.awards.filter((a) => a.competitionId !== competitionId)
        const awards: Award[] = []
        for (const cat of db.categories.filter((c) => c.competitionId === competitionId)) {
          const top = standings.filter((s) => s.categoryId === cat.id && s.categoryRank === 1)[0]
          if (top) awards.push({ id: uid('aw'), competitionId, type: 'category_winner', label: `${cat.name} winner`, teamId: top.teamId })
        }
        const coding = db.stages.find((s) => s.competitionId === competitionId && s.kind === 'coding')
        if (coding) {
          ;[...standings]
            .filter((s) => s.stageScores[coding.id] != null)
            .sort((a, b) => (b.stageScores[coding.id] ?? 0) - (a.stageScores[coding.id] ?? 0) || a.runtimeMs - b.runtimeMs)
            .slice(0, 3)
            .forEach((s, i) => awards.push({ id: uid('aw'), competitionId, type: 'coding_top', label: `Coding round, place ${i + 1}`, teamId: s.teamId, place: i + 1 }))
        }
        db.awards.push(...awards)
        log('Published awards', 'competition', competitionId, { after: { awards: awards.length } })
        return awards.length
      })
    },
    postAnnouncement(a) {
      need('organizer')
      return write(() => {
        const row = { ...a, id: uid('an'), at: nowIso() }
        db.announcements.push(row)
        log('Posted announcement', 'announcement', row.id, { after: { title: a.title } })
      })
    },

    recordAttendance(sessionId, participantId, method, status) {
      const actor = need('organizer', 'coordinator')
      return write(() => {
        const p = db.participants.find((x) => x.id === participantId)
        if (!p) throw new Error('That ID does not match a participant.')
        if (actor.role === 'coordinator' && (actor as { institutionId: ID }).institutionId !== p.institutionId) throw new Error('Coordinators can only check in their own participants.')
        const ses = db.sessions.find((x) => x.id === sessionId)
        if (ses && (status === 'present' || status === 'late') && Date.now() < new Date(ses.startsAt).getTime() - 2 * 3600000) throw new Error('Check in opens on the day of the session.')
        const existing = db.attendance.find((a) => a.sessionId === sessionId && a.participantId === participantId)
        if (existing) {
          existing.status = status
          existing.method = method
          existing.recordedAt = nowIso()
        } else {
          db.attendance.push({ id: uid('att'), sessionId, participantId, method, status, recordedAt: nowIso(), recordedBy: actor.id })
        }
        log('Recorded attendance', 'attendance', `${sessionId}:${participantId}`, { after: { status, method } })
      })
    },

    saveEvaluation(assignmentId, draft, submit) {
      const judge = need('judge')
      return write(() => {
        const a = db.assignments.find((x) => x.id === assignmentId)
        if (!a || a.judgeId !== judge.id) throw new Error('This team is not assigned to you.')
        const stage = db.stages.find((s) => s.id === a.stageId)!
        const now = Date.now()
        if (now < new Date(stage.opensAt).getTime() || now > new Date(stage.closesAt).getTime()) throw new Error('The judging window for this stage is closed.')
        let e = db.evaluations.find((x) => x.assignmentId === assignmentId)
        if (e && e.status !== 'draft') throw new Error('Marks are submitted and locked. Request a correction instead.')
        if (submit) {
          const crit = db.criteria.filter((c) => c.stageId === stage.id)
          const missing = crit.filter((c) => draft.scores[c.id] == null)
          if (missing.length) throw new Error(`Add a mark for ${missing.map((m) => m.name).join(', ')}.`)
        }
        if (!e) {
          e = { id: uid('ev'), assignmentId, status: 'draft', scores: {}, comment: '', updatedAt: nowIso() } as Evaluation
          db.evaluations.push(e)
        }
        e.scores = { ...draft.scores }
        e.comment = draft.comment
        e.bestParticipantId = draft.bestParticipantId
        e.updatedAt = nowIso()
        if (submit) {
          e.status = 'submitted'
          e.submittedAt = nowIso()
          log('Submitted marks', 'evaluation', e.id, { after: e.scores })
        }
      })
    },
    requestCorrection(evaluationId, criterionId, to, reason) {
      const judge = need('judge')
      return write(() => {
        const e = db.evaluations.find((x) => x.id === evaluationId)
        const a = e && db.assignments.find((x) => x.id === e.assignmentId)
        if (!e || !a || a.judgeId !== judge.id) throw new Error('You can only correct your own marks.')
        if (e.status === 'draft') throw new Error('This is still a draft. Change the mark directly.')
        const crit = db.criteria.find((c) => c.id === criterionId && c.stageId === a.stageId)
        if (!crit) throw new Error('That criterion is not part of this stage.')
        if (!(to >= 0 && to <= crit.maxMark)) throw new Error(`The mark has to be between 0 and ${crit.maxMark}.`)
        if (!reason.trim()) throw new Error('Say why the mark should change.')
        if (db.corrections.some((c) => c.evaluationId === evaluationId && c.criterionId === criterionId && c.status === 'pending')) throw new Error('A correction for this criterion is already waiting.')
        const row = { id: uid('cor'), evaluationId, criterionId, from: e.scores[criterionId] ?? 0, to, reason, status: 'pending' as const, requestedBy: judge.id, requestedAt: nowIso() }
        db.corrections.push(row)
        log('Requested mark correction', 'mark_correction', row.id, { before: { mark: row.from }, after: { mark: to }, reason })
      })
    },

    requestMemberChange(input) {
      const c = need('coordinator')
      return write(() => {
        if (!ownsTeam(c, input.teamId)) throw new Error('You can only change teams from your own institution.')
        if (!db.memberships.some((m) => m.teamId === input.teamId && m.participantId === input.outParticipantId && !m.leftOn)) throw new Error('That person is not in this team.')
        if (db.memberChanges.some((m) => m.teamId === input.teamId && m.outParticipantId === input.outParticipantId && m.status === 'pending')) throw new Error('A change for this person is already waiting.')
        if (!input.inName.trim() || !input.reason.trim()) throw new Error('Add the new member’s name and a reason.')
        const row = { ...input, id: uid('mc'), status: 'pending' as const, requestedAt: nowIso(), requestedBy: c.id }
        db.memberChanges.push(row)
        log('Requested member change', 'member_change', row.id, { reason: input.reason })
      })
    },
    setPreferences(teamId, categoryIds) {
      const actor = need('coordinator', 'participant')
      return write(() => {
        if (!ownsTeam(actor, teamId)) throw new Error('You can only change your own team’s preferences.')
        const t = db.teams.find((x) => x.id === teamId)!
        const valid = new Set(db.categories.filter((c) => c.competitionId === t.competitionId).map((c) => c.id))
        if (categoryIds.length !== valid.size || !categoryIds.every((id) => valid.has(id))) throw new Error('Rank every category exactly once.')
        log('Updated category preferences', 'team', teamId, { before: t.preferences, after: categoryIds })
        t.preferences = categoryIds
      })
    },
    setGuardianConsent(participantId, given) {
      const actor = need('coordinator', 'organizer')
      return write(() => {
        const p = db.participants.find((x) => x.id === participantId)
        if (!p) throw new Error('Participant not found.')
        if (actor.role === 'coordinator' && (actor as { institutionId: ID }).institutionId !== p.institutionId) throw new Error('You can only update your own participants.')
        log(given ? 'Recorded guardian consent' : 'Removed guardian consent', 'participant', participantId, { before: { guardianConsent: p.guardianConsent }, after: { guardianConsent: given } })
        p.guardianConsent = given
      })
    },
    submitProject(input) {
      const actor = need('participant', 'coordinator')
      return write(() => {
        if (!ownsTeam(actor, input.teamId)) throw new Error('You can only submit for your own team.')
        const stage = stageOpenFor(input.stageId, input.teamId)
        if (stage.kind !== 'judged') throw new Error('Coding rounds take code, not projects.')
        if (!/^https?:\/\//.test(input.link)) throw new Error('Add a link that starts with http.')
        db.projects = db.projects.filter((p) => !(p.stageId === input.stageId && p.teamId === input.teamId))
        const row = { ...input, id: uid('prj'), submittedAt: nowIso() }
        db.projects.push(row)
        log('Submitted project', 'project', row.id, { after: { title: input.title } })
      })
    },
    submitCode(input) {
      const actor = need('participant')
      return write(() => {
        if (!ownsTeam(actor, input.teamId)) throw new Error('You can only submit for your own team.')
        const stage = stageOpenFor(input.stageId, input.teamId)
        const q = db.questions.find((x) => x.id === input.questionId)
        if (stage.kind !== 'coding' || !q || q.stageId !== stage.id || q.practice) throw new Error('That question is not part of this round.')
        if (input.isFinal) db.submissions.filter((s) => s.teamId === input.teamId && s.questionId === input.questionId).forEach((s) => (s.isFinal = false))
        const row = { ...input, id: uid('sub'), submittedAt: nowIso() }
        db.submissions.push(row)
        log('Submitted code', 'code_submission', row.id, { after: { passed: input.passed, total: input.total } })
      })
    },
    registerInstitution(input) {
      return write(() => {
        const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
        const dup = db.institutions.find((i) => norm(input.name).includes(norm(i.name)) || norm(i.name).includes(norm(input.name)))
        const row = { ...input, id: uid('ins'), status: 'pending' as const, registeredAt: nowIso(), possibleDuplicateOf: dup?.id }
        db.institutions.push(row)
        log('Requested institution registration', 'institution', row.id, { after: { name: input.name } })
        return row
      })
    },

    async resetDemo() {
      db = seed()
      save()
      await delay(300)
      emit()
    },
  }
  return source
}

function pickKeys<T extends object>(o: T, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, (o as Record<string, unknown>)[k]]))
}
