/**
 * The one contract between the UI and wherever the data lives.
 *
 * Two adapters implement it:
 *   mock      in browser demo data (src/data/mock), saved to localStorage. Default.
 *   supabase  the real project (src/data/supabase). Wire it up last.
 *
 * The UI only ever imports `data` from src/data, never an adapter, so switching is one env var:
 * VITE_DATA_SOURCE=mock | supabase.
 */
import type {
  Announcement,
  AnyPerson,
  AppUser,
  Attendance,
  AttendanceStatus,
  AuditEntry,
  Award,
  Category,
  CodeSubmission,
  CodingQuestion,
  Competition,
  ConflictOfInterest,
  Coordinator,
  Evaluation,
  EvaluationCriterion,
  ID,
  Institution,
  Judge,
  JudgeAssignment,
  MarkCorrection,
  MemberChange,
  Organizer,
  Participant,
  PastEdition,
  Project,
  ReleaseStatus,
  Session,
  SimilarityFlag,
  Stage,
  Team,
  TeamMembership,
  Venue,
  VerificationStatus,
} from '../domain/types'

/** Everything about one competition that the signed in role is allowed to see. */
export interface CompetitionBundle {
  competition: Competition
  categories: Category[]
  stages: Stage[]
  criteria: EvaluationCriterion[]
  questions: CodingQuestion[]
  sessions: Session[]
  venues: Venue[]
  institutions: Institution[]
  teams: Team[]
  memberships: TeamMembership[]
  participants: Participant[]
  coordinators: Coordinator[]
  organizers: Organizer[]
  judges: Judge[]
  conflicts: ConflictOfInterest[]
  assignments: JudgeAssignment[]
  evaluations: Evaluation[]
  corrections: MarkCorrection[]
  memberChanges: MemberChange[]
  projects: Project[]
  submissions: CodeSubmission[]
  flags: SimilarityFlag[]
  attendance: Attendance[]
  awards: Award[]
  announcements: Announcement[]
}

export interface SignedIn {
  user: AppUser
  person: AnyPerson
}

export interface DemoAccount {
  personId: ID
  name: string
  role: AnyPerson['role']
  title: string
  detail: string
}

export interface NewCompetition {
  name: string
  tagline: string
  year: number
  edition: number
  startDate: string
  endDate: string
  finalistsPerCategory: number
  categories: { code: string; name: string; cap: number }[]
}

export interface EvaluationDraft {
  scores: Record<ID, number>
  comment: string
  bestParticipantId?: ID
}

export interface DataSource {
  readonly kind: 'mock' | 'supabase'

  /* Live updates: called after any change, so screens can refresh. */
  subscribe(listener: () => void): () => void

  /* Auth */
  auth: {
    current(): Promise<SignedIn | null>
    /** Mock only: one click sign in as a seeded person. */
    demoAccounts(): Promise<DemoAccount[]>
    signInDemo(personId: ID): Promise<SignedIn>
    signInWithPassword(email: string, password: string): Promise<SignedIn>
    signOut(): Promise<void>
  }

  /* Reads */
  listCompetitions(): Promise<Competition[]>
  competitionBySlug(slug: string): Promise<Competition | null>
  bundle(competitionId: ID): Promise<CompetitionBundle>
  /** What anyone on the internet may see, whoever is signed in on this device. */
  publicBundle(competitionId: ID): Promise<CompetitionBundle>
  pastEditions(): Promise<PastEdition[]>
  audit(competitionId: ID): Promise<AuditEntry[]>

  /* Organizer: setup */
  createCompetition(input: NewCompetition): Promise<Competition>
  updateCompetition(id: ID, patch: Partial<Competition>): Promise<void>
  saveCategory(category: Omit<Category, 'id'> & { id?: ID }): Promise<void>
  saveStage(stage: Omit<Stage, 'id'> & { id?: ID }): Promise<Stage>
  saveCriteria(stageId: ID, criteria: Omit<EvaluationCriterion, 'stageId'>[]): Promise<void>
  setStageRelease(stageId: ID, status: ReleaseStatus): Promise<void>

  /* Organizer: people */
  verifyInstitution(id: ID, status: VerificationStatus, reason?: string): Promise<void>
  allocateCategories(competitionId: ID): Promise<number>
  setTeamCategory(teamId: ID, categoryId: ID | undefined): Promise<void>
  decideMemberChange(id: ID, approve: boolean): Promise<void>

  /* Organizer: judging */
  assignJudge(judgeId: ID, stageId: ID, teamId: ID): Promise<void>
  unassignJudge(assignmentId: ID): Promise<void>
  autoAssign(stageId: ID, judgesPerTeam: number): Promise<number>
  decideCorrection(id: ID, approve: boolean): Promise<void>
  decideFlag(id: ID, status: SimilarityFlag['status']): Promise<void>
  publishAwards(competitionId: ID): Promise<number>
  postAnnouncement(a: Omit<Announcement, 'id' | 'at'>): Promise<void>

  /* Attendance */
  recordAttendance(sessionId: ID, participantId: ID, method: 'qr' | 'manual', status: AttendanceStatus): Promise<void>

  /* Judges */
  saveEvaluation(assignmentId: ID, draft: EvaluationDraft, submit: boolean): Promise<void>
  requestCorrection(evaluationId: ID, criterionId: ID, to: number, reason: string): Promise<void>

  /* Participants and coordinators */
  requestMemberChange(input: Omit<MemberChange, 'id' | 'status' | 'requestedAt' | 'requestedBy'>): Promise<void>
  setPreferences(teamId: ID, categoryIds: ID[]): Promise<void>
  /** Coordinators record that a parent or guardian has given consent. */
  setGuardianConsent(participantId: ID, given: boolean): Promise<void>
  submitProject(input: Omit<Project, 'id' | 'submittedAt'>): Promise<void>
  submitCode(input: Omit<CodeSubmission, 'id' | 'submittedAt'>): Promise<void>
  registerInstitution(input: Pick<Institution, 'name' | 'city' | 'type' | 'contactEmail'>): Promise<Institution>

  /* Demo */
  resetDemo?(): Promise<void>
}
