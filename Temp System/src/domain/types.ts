/**
 * CoMax domain model.
 *
 * Mirrors the Supabase schema with the CoMax names (institution, coordinator, participant,
 * category, session, organization). Field names are camelCase here; the Supabase adapter maps
 * them to snake_case columns. Nothing in here is specific to one event: every stage, criterion,
 * weight, cap and total is organizer configuration.
 */

export type ID = string
export type ISODate = string

/* ---------- Tenancy and people ---------- */

export interface Organization {
  id: ID
  name: string
  slug: string
}

export type Role = 'organizer' | 'judge' | 'coordinator' | 'participant'

/** PERSON superclass. Organizer, judge, coordinator and participant share its id. */
export interface Person {
  id: ID
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: Role
}

export interface Organizer extends Person {
  role: 'organizer'
  organizationId: ID
}

export interface Judge extends Person {
  role: 'judge'
  organizationId: ID
  isChief: boolean
  expertise: string
  /** Institution the judge is linked to, used for automatic conflict of interest. */
  affiliationInstitutionId?: ID
}

export interface Coordinator extends Person {
  role: 'coordinator'
  institutionId: ID
}

export interface Participant extends Person {
  role: 'participant'
  institutionId: ID
  grade: string
  /** Under 18 participants need guardian consent before taking part. */
  isMinor: boolean
  guardianConsent: boolean
}

export type AnyPerson = Organizer | Judge | Coordinator | Participant

/** Login account. In Supabase, app_user.id = auth.users.id and personId is unique. */
export interface AppUser {
  id: ID
  personId: ID
  role: Role
}

/* ---------- Competition structure ---------- */

export type CompetitionStatus = 'draft' | 'registration' | 'live' | 'completed'

export interface Competition {
  id: ID
  organizationId: ID
  name: string
  slug: string
  edition: number
  year: number
  tagline: string
  startDate: ISODate
  endDate: ISODate
  status: CompetitionStatus
  /** How many teams per category reach the finale. Organizer defined. */
  finalistsPerCategory: number
  /** What the public page is allowed to show. */
  publicShowsParticipantNames: boolean
}

export interface Category {
  id: ID
  competitionId: ID
  code: string
  name: string
  cap: number
  hue: number
}

export interface Venue {
  id: ID
  name: string
  city: string
}

export type StageKind = 'coding' | 'judged'
export type ScoringMethod = 'chief_only' | 'chief_weighted' | 'average'
export type ReleaseStatus = 'hidden' | 'released'

/** STAGE superclass; coding and judged stages differ by kind and the fields they use. */
export interface Stage {
  id: ID
  competitionId: ID
  name: string
  kind: StageKind
  order: number
  opensAt: ISODate
  closesAt: ISODate
  /** The maximum this stage contributes, set by the organizer. */
  maxTotal: number
  countsToFinal: boolean
  /** Only finalists take part (for example a finale). */
  finalistsOnly: boolean
  scoringMethod: ScoringMethod
  /** Share of the chief judge in percent when scoringMethod is chief_weighted. */
  chiefWeight: number
  releaseStatus: ReleaseStatus
}

export interface EvaluationCriterion {
  id: ID
  stageId: ID
  name: string
  description: string
  /** Relative weight in percent. Weights in a stage add up to 100. */
  weight: number
  maxMark: number
  order: number
}

export interface TestCase {
  id: ID
  input: unknown
  expected: unknown
  hidden: boolean
}

export interface CodingQuestion {
  id: ID
  stageId: ID
  title: string
  prompt: string
  starter: string
  points: number
  testCases: TestCase[]
  practice: boolean
}

export type SessionType = 'opening' | 'round' | 'workshop' | 'finale'

export interface Session {
  id: ID
  competitionId: ID
  stageId?: ID
  title: string
  sessionType: SessionType
  venueId: ID
  startsAt: ISODate
  endsAt: ISODate
}

/* ---------- Institutions and teams ---------- */

export type VerificationStatus = 'pending' | 'verified' | 'rejected'

export interface Institution {
  id: ID
  name: string
  city: string
  type: 'school' | 'university' | 'club'
  status: VerificationStatus
  registeredAt: ISODate
  /** Set when duplicate detection thinks this matches an existing institution. */
  possibleDuplicateOf?: ID
  contactEmail: string
}

export interface Team {
  id: ID
  competitionId: ID
  institutionId: ID
  name: string
  /** Category ids in order of preference. */
  preferences: ID[]
  allocatedCategoryId?: ID
  createdAt: ISODate
}

export interface TeamMembership {
  id: ID
  teamId: ID
  participantId: ID
  joinedOn: ISODate
  leftOn?: ISODate
  isLead: boolean
}

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface MemberChange {
  id: ID
  teamId: ID
  outParticipantId: ID
  inName: string
  inGrade: string
  reason: string
  status: RequestStatus
  requestedAt: ISODate
  requestedBy: ID
  decidedBy?: ID
}

/* ---------- Work ---------- */

export interface Project {
  id: ID
  stageId: ID
  teamId: ID
  title: string
  summary: string
  link: string
  submittedAt: ISODate
}

export interface CodeSubmission {
  id: ID
  stageId: ID
  teamId: ID
  questionId: ID
  language: 'javascript'
  sourceCode: string
  passed: number
  total: number
  runtimeMs: number
  submittedAt: ISODate
  isFinal: boolean
}

export interface SimilarityFlag {
  id: ID
  stageId: ID
  questionId: ID
  submissionA: ID
  submissionB: ID
  score: number
  status: 'open' | 'cleared' | 'confirmed'
}

/* ---------- Judging ---------- */

export interface ConflictOfInterest {
  id: ID
  judgeId: ID
  institutionId: ID
  reason: string
}

export interface JudgeAssignment {
  id: ID
  judgeId: ID
  stageId: ID
  teamId: ID
}

export type EvaluationStatus = 'draft' | 'submitted' | 'locked'

export interface Evaluation {
  id: ID
  assignmentId: ID
  status: EvaluationStatus
  /** criterionId to mark */
  scores: Record<ID, number>
  comment: string
  bestParticipantId?: ID
  updatedAt: ISODate
  submittedAt?: ISODate
}

export interface MarkCorrection {
  id: ID
  evaluationId: ID
  criterionId: ID
  from: number
  to: number
  reason: string
  status: RequestStatus
  requestedBy: ID
  requestedAt: ISODate
  decidedBy?: ID
  decidedAt?: ISODate
}

/* ---------- Results ---------- */

export type AwardType = 'category_winner' | 'finale_place' | 'coding_top' | 'best_participant'

export interface Award {
  id: ID
  competitionId: ID
  type: AwardType
  label: string
  teamId: ID
  participantId?: ID
  place?: number
}

/* ---------- Attendance ---------- */

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused'

export interface Attendance {
  id: ID
  sessionId: ID
  participantId: ID
  method: 'qr' | 'manual'
  status: AttendanceStatus
  recordedAt: ISODate
  recordedBy: ID
}

/* ---------- Shared ---------- */

export interface AuditEntry {
  id: ID
  at: ISODate
  actorId: ID
  action: string
  entity: string
  entityId: ID
  /** Set when the change belongs to one competition. Institution and participant changes apply to all. */
  competitionId?: ID
  before?: unknown
  after?: unknown
  reason?: string
}

export interface Announcement {
  id: ID
  competitionId: ID
  title: string
  body: string
  at: ISODate
  audience: 'everyone' | 'participants' | 'judges'
}

/** A past edition as kept in history. */
export interface PastEdition {
  id: ID
  name: string
  year: number
  edition: number
  teams: number
  institutions: number
  winners: { category: string; team: string; institution: string }[]
}
