/**
 * Clearly fake demo data. Every name, school and number here is invented.
 * Dates are generated relative to the moment of seeding, so the demo always has a live round.
 */
import type {
  Announcement,
  AppUser,
  Attendance,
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
  Institution,
  Judge,
  JudgeAssignment,
  MarkCorrection,
  MemberChange,
  Organization,
  Organizer,
  Participant,
  PastEdition,
  Project,
  Session,
  SimilarityFlag,
  Stage,
  Team,
  TeamMembership,
  Venue,
} from '../../domain/types'

export interface MockDB {
  version: number
  organizations: Organization[]
  competitions: Competition[]
  categories: Category[]
  stages: Stage[]
  criteria: EvaluationCriterion[]
  questions: CodingQuestion[]
  sessions: Session[]
  venues: Venue[]
  institutions: Institution[]
  teams: Team[]
  memberships: TeamMembership[]
  organizers: Organizer[]
  participants: Participant[]
  coordinators: Coordinator[]
  judges: Judge[]
  users: AppUser[]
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
  audit: AuditEntry[]
  pastEditions: PastEdition[]
}

export const SEED_VERSION = 4

/** Mulberry32: small, fast, deterministic. */
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seed(): MockDB {
  const r = rng(20270308)
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
  const now = Date.now()
  const day = 86_400_000
  const at = (days: number, hour = 9, min = 0) => {
    const d = new Date(now + days * day)
    d.setHours(hour, min, 0, 0)
    return d.toISOString()
  }

  const org: Organization = { id: 'org1', name: 'Demo Organization', slug: 'demo' }
  const comp: Competition = {
    id: 'cmp1',
    organizationId: org.id,
    name: 'Spring Hackathon 2027',
    slug: 'springhackathon2027',
    edition: 3,
    year: 2027,
    tagline: 'Build something that matters, in teams of four, across three cities.',
    startDate: at(-24).slice(0, 10),
    endDate: at(26).slice(0, 10),
    status: 'live',
    finalistsPerCategory: 2,
    publicShowsParticipantNames: false,
  }

  const categories: Category[] = [
    { id: 'cat1', competitionId: comp.id, code: 'HW', name: 'Health and wellbeing', cap: 10, hue: 350 },
    { id: 'cat2', competitionId: comp.id, code: 'CE', name: 'Clean energy', cap: 8, hue: 160 },
    { id: 'cat3', competitionId: comp.id, code: 'SC', name: 'Smart cities', cap: 8, hue: 215 },
    { id: 'cat4', competitionId: comp.id, code: 'ED', name: 'Learning and education', cap: 10, hue: 38 },
  ]

  const stages: Stage[] = [
    { id: 'stg1', competitionId: comp.id, name: 'Coding round', kind: 'coding', order: 1, opensAt: at(-20, 9), closesAt: at(-20, 12), maxTotal: 30, countsToFinal: true, finalistsOnly: false, scoringMethod: 'average', chiefWeight: 0, releaseStatus: 'released' },
    { id: 'stg2', competitionId: comp.id, name: 'Proposal review', kind: 'judged', order: 2, opensAt: at(-14), closesAt: at(-6, 17), maxTotal: 30, countsToFinal: true, finalistsOnly: false, scoringMethod: 'average', chiefWeight: 0, releaseStatus: 'hidden' },
    { id: 'stg3', competitionId: comp.id, name: 'Prototype presentations', kind: 'judged', order: 3, opensAt: at(-1, 8), closesAt: at(3, 18), maxTotal: 40, countsToFinal: true, finalistsOnly: false, scoringMethod: 'chief_weighted', chiefWeight: 40, releaseStatus: 'hidden' },
    { id: 'stg4', competitionId: comp.id, name: 'Grand finale', kind: 'judged', order: 4, opensAt: at(25, 9), closesAt: at(25, 17), maxTotal: 100, countsToFinal: true, finalistsOnly: true, scoringMethod: 'chief_only', chiefWeight: 100, releaseStatus: 'hidden' },
  ]

  const crit = (stageId: string, list: [string, string, number, number][]): EvaluationCriterion[] =>
    list.map(([name, description, weight, maxMark], i) => ({ id: `${stageId}c${i + 1}`, stageId, name, description, weight, maxMark, order: i }))
  const criteria = [
    ...crit('stg2', [
      ['Problem understanding', 'How well the team frames a real problem and who it affects.', 30, 10],
      ['Originality', 'A fresh angle rather than a copy of an existing product.', 30, 10],
      ['Feasibility', 'Can this be built and tested within the competition.', 25, 10],
      ['Clarity', 'Writing, structure and evidence.', 15, 5],
    ]),
    ...crit('stg3', [
      ['Technical build', 'Working software, sensible architecture, quality of code.', 35, 10],
      ['Impact', 'Value to the people the problem affects.', 25, 10],
      ['Design and usability', 'How easy and pleasant it is to use.', 20, 10],
      ['Presentation', 'Story, demo and answers to questions.', 20, 10],
    ]),
    ...crit('stg4', [
      ['Impact', 'Evidence the solution makes a difference.', 30, 10],
      ['Execution', 'Completeness and polish of the build.', 30, 10],
      ['Pitch', 'Clarity and confidence on stage.', 20, 10],
      ['Questions', 'Handling of the panel questions.', 20, 10],
    ]),
  ]

  const tc = (id: string, input: unknown, expected: unknown, hidden = true) => ({ id, input, expected, hidden })
  const questions: CodingQuestion[] = [
    {
      id: 'q1', stageId: 'stg1', title: 'Sum of evens', points: 10, practice: false,
      prompt: 'Given an array of integers, return the sum of the even numbers. An empty array sums to 0.',
      starter: 'function solve(numbers) {\n  // numbers: number[]\n  return 0\n}\n',
      testCases: [tc('q1t1', [1, 2, 3, 4], 6, false), tc('q1t2', [], 0, false), tc('q1t3', [-2, -3, 8], 6), tc('q1t4', [7, 9, 11], 0), tc('q1t5', [10, 20, 30, 1], 60)],
    },
    {
      id: 'q2', stageId: 'stg1', title: 'Palindrome check', points: 10, practice: false,
      prompt: 'Return true when the text reads the same both ways, ignoring case, spaces and punctuation.',
      starter: 'function solve(text) {\n  // text: string\n  return false\n}\n',
      testCases: [tc('q2t1', 'Never odd or even', true, false), tc('q2t2', 'CoMax', false, false), tc('q2t3', 'A man, a plan, a canal: Panama', true), tc('q2t4', '', true), tc('q2t5', 'ab', false)],
    },
    {
      id: 'q3', stageId: 'stg1', title: 'Top scorer', points: 15, practice: false,
      prompt: 'Given a list of { name, score } entries, return the name with the highest score. On a tie, return the one that appears first.',
      starter: 'function solve(entries) {\n  // entries: { name: string, score: number }[]\n  return ""\n}\n',
      testCases: [tc('q3t1', [{ name: 'Ada', score: 7 }, { name: 'Lin', score: 9 }], 'Lin', false), tc('q3t2', [{ name: 'A', score: 5 }, { name: 'B', score: 5 }], 'A', false), tc('q3t3', [{ name: 'X', score: -1 }], 'X'), tc('q3t4', [{ name: 'P', score: 3 }, { name: 'Q', score: 12 }, { name: 'R', score: 12 }], 'Q')],
    },
    {
      id: 'p1', stageId: 'stg1', title: 'Reverse words', points: 0, practice: true,
      prompt: 'Practice: return the words of a sentence in reverse order, separated by single spaces.',
      starter: 'function solve(sentence) {\n  return sentence\n}\n',
      testCases: [tc('p1t1', 'hello brave new world', 'world new brave hello', false), tc('p1t2', 'one', 'one', false), tc('p1t3', 'a b', 'b a')],
    },
    {
      id: 'p2', stageId: 'stg1', title: 'Count vowels', points: 0, practice: true,
      prompt: 'Practice: count the vowels (a, e, i, o, u) in a string, in any case.',
      starter: 'function solve(text) {\n  return 0\n}\n',
      testCases: [tc('p2t1', 'Competition', 4, false), tc('p2t2', 'xyz', 0, false), tc('p2t3', 'AEIOU', 5)],
    },
  ]

  const venues: Venue[] = [
    { id: 'v1', name: 'North Hall', city: 'Colombo' },
    { id: 'v2', name: 'Harbour Centre', city: 'Galle' },
    { id: 'v3', name: 'Lake Pavilion', city: 'Kurunegala' },
    { id: 'v4', name: 'Main Auditorium', city: 'Colombo' },
  ]

  const sessions: Session[] = [
    { id: 'ses1', competitionId: comp.id, title: 'Opening session', sessionType: 'opening', venueId: 'v4', startsAt: at(-24, 9), endsAt: at(-24, 12) },
    { id: 'ses2', competitionId: comp.id, stageId: 'stg1', title: 'Coding round day', sessionType: 'round', venueId: 'v1', startsAt: at(-20, 9), endsAt: at(-20, 12) },
    { id: 'ses3', competitionId: comp.id, title: 'Proposal writing workshop', sessionType: 'workshop', venueId: 'v2', startsAt: at(-17, 14), endsAt: at(-17, 16) },
    { id: 'ses4', competitionId: comp.id, stageId: 'stg3', title: 'Prototype day, Colombo', sessionType: 'round', venueId: 'v1', startsAt: at(0, 8), endsAt: at(0, 17) },
    { id: 'ses5', competitionId: comp.id, stageId: 'stg3', title: 'Prototype day, Galle', sessionType: 'round', venueId: 'v2', startsAt: at(1, 8), endsAt: at(1, 17) },
    { id: 'ses6', competitionId: comp.id, stageId: 'stg3', title: 'Prototype day, Kurunegala', sessionType: 'round', venueId: 'v3', startsAt: at(2, 8), endsAt: at(2, 17) },
    { id: 'ses7', competitionId: comp.id, stageId: 'stg4', title: 'Grand finale', sessionType: 'finale', venueId: 'v4', startsAt: at(25, 9), endsAt: at(25, 18) },
  ]

  const instNames: [string, string, Institution['type']][] = [
    ['Lakeside College', 'Colombo', 'school'],
    ['Hillcrest International School', 'Colombo', 'school'],
    ['Riverbend Academy', 'Galle', 'school'],
    ['Harbour View College', 'Galle', 'school'],
    ['St. Alden College', 'Kurunegala', 'school'],
    ['Greenfield Central College', 'Kurunegala', 'school'],
    ['Northgate Academy', 'Colombo', 'school'],
    ['Southport Girls School', 'Galle', 'school'],
    ['Westwood College', 'Colombo', 'school'],
    ['Mapleton International', 'Kurunegala', 'school'],
    ['Cedar Grove School', 'Colombo', 'school'],
    ['Sunrise College', 'Galle', 'school'],
  ]
  const institutions: Institution[] = instNames.map(([name, city, type], i) => ({
    id: `ins${i + 1}`,
    name,
    city,
    type,
    status: 'verified',
    registeredAt: at(-60 + i),
    contactEmail: `office@${name.toLowerCase().replace(/[^a-z]+/g, '')}.example`,
  }))
  institutions.push(
    { id: 'ins13', name: 'Lakeside College Colombo', city: 'Colombo', type: 'school', status: 'pending', registeredAt: at(-2, 15), possibleDuplicateOf: 'ins1', contactEmail: 'ict@lakesidecollegecolombo.example' },
    { id: 'ins14', name: 'Palmview Academy', city: 'Kurunegala', type: 'school', status: 'pending', registeredAt: at(-1, 11), contactEmail: 'office@palmview.example' },
    { id: 'ins15', name: 'Bayside Coding Club', city: 'Galle', type: 'club', status: 'pending', registeredAt: at(0, 8, 40), contactEmail: 'hello@baysideclub.example' },
    { id: 'ins16', name: 'Test School 123', city: 'Colombo', type: 'school', status: 'rejected', registeredAt: at(-9), contactEmail: 'x@test.example' },
  )

  const first = ['Amaya', 'Kavin', 'Nethmi', 'Dinuk', 'Sanduni', 'Ravin', 'Tharushi', 'Imesh', 'Senuri', 'Yasith', 'Hiruni', 'Chamod', 'Methuli', 'Sahan', 'Oshadi', 'Lasith', 'Dilmi', 'Pasindu', 'Ishara', 'Kaveesha', 'Nuwan', 'Sachini', 'Janith', 'Thisuri', 'Ashen', 'Minuri', 'Vihan', 'Ruvini', 'Tharun', 'Anjali']
  const last = ['Fernando', 'Perera', 'Silva', 'Jayasinghe', 'Wickrama', 'Bandara', 'Gunawardena', 'Ratnayake', 'Herath', 'Dissanayake', 'Senanayake', 'Wijesinghe', 'Karunaratne', 'Abeysekera', 'Mendis', 'Samarasinghe']

  const teamNames = ['Aurora', 'Kestrel', 'Byte Club', 'Northwind', 'Quantum Leap', 'Pixel Forge', 'Code Crafters', 'Nimbus', 'Helix', 'Vertex', 'Solaris', 'Orbit', 'Lumen', 'Cobalt', 'Echo', 'Zenith', 'Catalyst', 'Ember', 'Polaris', 'Tidal', 'Atlas', 'Nova', 'Fusion', 'Prism', 'Comet', 'Sparrow', 'Cipher', 'Monsoon', 'Lotus', 'Falcon', 'Ripple', 'Granite']

  const participants: Participant[] = []
  const teams: Team[] = []
  const memberships: TeamMembership[] = []
  let pIdx = 0
  const newParticipant = (institutionId: string, grade: string): Participant => {
    pIdx++
    const fn = first[(pIdx * 7) % first.length]
    const ln = last[(pIdx * 5 + Math.floor(pIdx / 3)) % last.length]
    return {
      id: `per-p${pIdx}`,
      role: 'participant',
      firstName: fn,
      lastName: ln,
      email: `${fn}.${ln}${pIdx}`.toLowerCase() + '@student.example',
      institutionId,
      grade,
      isMinor: true,
      guardianConsent: r() > 0.06,
    }
  }

  teamNames.forEach((tn, i) => {
    const inst = institutions[i % 12]
    const prefs = [...categories.map((c) => c.id)].sort(() => r() - 0.5)
    const team: Team = {
      id: `tm${i + 1}`,
      competitionId: comp.id,
      institutionId: inst.id,
      name: tn.startsWith('Byte') || tn.startsWith('Code') || tn.startsWith('Quantum') || tn.startsWith('Pixel') ? tn : `Team ${tn}`,
      preferences: prefs,
      createdAt: at(-50 + i * 0.5),
    }
    teams.push(team)
    const size = i % 5 === 0 ? 3 : 4
    for (let m = 0; m < size; m++) {
      const p = newParticipant(inst.id, pick(['Grade 10', 'Grade 11', 'Grade 12', 'Grade 13']))
      participants.push(p)
      memberships.push({ id: `mb${pIdx}`, teamId: team.id, participantId: p.id, joinedOn: team.createdAt, isLead: m === 0 })
    }
  })
  // The demo participant should have consent and a nice name.
  participants[0].firstName = 'Senuri'
  participants[0].lastName = 'Fernando'
  participants[0].email = 'senuri.fernando@student.example'
  participants[0].guardianConsent = true

  // Allocation by preference within caps (organizer already ran it once).
  const used: Record<string, number> = {}
  for (const t of teams) {
    const c = t.preferences.find((id) => (used[id] ?? 0) < (categories.find((x) => x.id === id)?.cap ?? 0))
    t.allocatedCategoryId = c
    if (c) used[c] = (used[c] ?? 0) + 1
  }

  // A recorded replacement: one member left, a new one joined.
  const replacedTeam = teams[4]
  const outM = memberships.find((m) => m.teamId === replacedTeam.id && !m.isLead)!
  outM.leftOn = at(-12).slice(0, 10)
  const replacement = newParticipant(replacedTeam.institutionId, 'Grade 12')
  participants.push(replacement)
  memberships.push({ id: `mb${pIdx}`, teamId: replacedTeam.id, participantId: replacement.id, joinedOn: at(-12).slice(0, 10), isLead: false })

  const organizers: Organizer[] = [
    { id: 'per-o1', role: 'organizer', firstName: 'Ishani', lastName: 'Wijeratne', email: 'ishani@demo-org.example', organizationId: org.id },
    { id: 'per-o2', role: 'organizer', firstName: 'Ruwan', lastName: 'Kularatne', email: 'ruwan@demo-org.example', organizationId: org.id },
  ]

  const judgeSeed: [string, string, boolean, string, string?][] = [
    ['Nadeesha', 'Gamage', true, 'Software engineering'],
    ['Harsha', 'Liyanage', true, 'Product design'],
    ['Malith', 'Rodrigo', false, 'Data science'],
    ['Shanika', 'Peiris', false, 'Embedded systems', 'ins1'],
    ['Kasun', 'Edirisinghe', false, 'Entrepreneurship'],
    ['Dulani', 'Kumara', false, 'Public health'],
    ['Pradeep', 'Weerasinghe', false, 'Renewable energy'],
    ['Thilini', 'Amarasekara', false, 'Urban planning', 'ins7'],
  ]
  const judges: Judge[] = judgeSeed.map(([fn, ln, chief, exp, aff], i) => ({
    id: `per-j${i + 1}`,
    role: 'judge',
    firstName: fn,
    lastName: ln,
    email: `${fn}.${ln}`.toLowerCase() + '@judges.example',
    organizationId: org.id,
    isChief: chief,
    expertise: exp,
    affiliationInstitutionId: aff,
  }))
  const conflicts: ConflictOfInterest[] = judges
    .filter((j) => j.affiliationInstitutionId)
    .map((j, i) => ({ id: `coi${i + 1}`, judgeId: j.id, institutionId: j.affiliationInstitutionId!, reason: 'Former teacher at this institution' }))

  const coordinators: Coordinator[] = institutions.slice(0, 12).map((ins, i) => ({
    id: `per-c${i + 1}`,
    role: 'coordinator',
    firstName: pick(['Chathurika', 'Sunil', 'Manori', 'Ajith', 'Deepika', 'Rohan', 'Kumudu', 'Priyantha']),
    lastName: pick(last),
    email: `coordinator${i + 1}@${ins.contactEmail.split('@')[1]}`,
    institutionId: ins.id,
  }))
  coordinators[0].firstName = 'Manori'
  coordinators[0].lastName = 'Jayawardena'

  // Judge assignments for both judged stages before the finale: one chief plus two judges, no conflicts.
  const assignments: JudgeAssignment[] = []
  const evaluations: Evaluation[] = []
  const regular = judges.filter((j) => !j.isChief)
  const chiefs = judges.filter((j) => j.isChief)
  const conflicted = (judgeId: string, instId: string) => conflicts.some((c) => c.judgeId === judgeId && c.institutionId === instId)
  let aIdx = 0
  for (const stage of stages.filter((s) => s.kind === 'judged' && !s.finalistsOnly)) {
    const stageCrit = criteria.filter((c) => c.stageId === stage.id)
    teams.forEach((t, ti) => {
      const panel = [chiefs[ti % 2]]
      let k = ti
      while (panel.length < 3) {
        const j = regular[k % regular.length]
        k++
        if (!conflicted(j.id, t.institutionId) && !panel.includes(j)) panel.push(j)
      }
      // Quality of the team, so scores look consistent across judges.
      const quality = 0.45 + ((ti * 37) % 50) / 100
      panel.forEach((j) => {
        aIdx++
        const a: JudgeAssignment = { id: `as${aIdx}`, judgeId: j.id, stageId: stage.id, teamId: t.id }
        assignments.push(a)
        const live = stage.id === 'stg3'
        const progress = r()
        const status: Evaluation['status'] | null = !live ? 'locked' : progress < 0.45 ? 'submitted' : progress < 0.62 ? 'draft' : null
        // The demo regular judge (per-j3) keeps a few teams to mark live.
        if (status && !(live && j.id === 'per-j3' && ti % 3 !== 0)) {
          const scores: Record<string, number> = {}
          for (const c of stageCrit) {
            const v = quality * c.maxMark + (r() - 0.5) * c.maxMark * 0.3
            scores[c.id] = Math.max(0, Math.min(c.maxMark, Math.round(v * 2) / 2))
          }
          evaluations.push({
            id: `ev${aIdx}`,
            assignmentId: a.id,
            status,
            scores,
            comment: status === 'draft' ? '' : pick(['Clear problem and a credible plan.', 'Strong build, the demo could be tighter.', 'Good teamwork, needs more user evidence.', 'Ambitious idea, scope it down for the next round.']),
            updatedAt: live ? at(0, 8 + int(0, 3), int(0, 59)) : at(-7, 10 + int(0, 6)),
            submittedAt: status === 'draft' ? undefined : live ? at(0, 9 + int(0, 2)) : at(-7, 16),
            bestParticipantId: status !== 'draft' ? memberships.find((m) => m.teamId === t.id)?.participantId : undefined,
          })
        }
      })
    })
  }

  // Coding submissions.
  const submissions: CodeSubmission[] = []
  let sIdx = 0
  teams.forEach((t, ti) => {
    for (const q of questions.filter((x) => !x.practice)) {
      const skill = 0.35 + ((ti * 53) % 60) / 100
      const total = q.testCases.length
      const passed = Math.min(total, Math.max(0, Math.round(total * (skill + (r() - 0.5) * 0.3))))
      sIdx++
      submissions.push({
        id: `sub${sIdx}`,
        stageId: 'stg1',
        teamId: t.id,
        questionId: q.id,
        language: 'javascript',
        sourceCode: q.starter.replace(/return .*\n/, '// solution\n  return null\n'),
        passed,
        total,
        runtimeMs: int(4, 60),
        submittedAt: at(-20, 10 + int(0, 1), int(0, 59)),
        isFinal: true,
      })
    }
  })
  const flags: SimilarityFlag[] = [
    { id: 'flg1', stageId: 'stg1', questionId: 'q3', submissionA: submissions[2].id, submissionB: submissions[3 * 9 + 2].id, score: 0.91, status: 'open' },
    { id: 'flg2', stageId: 'stg1', questionId: 'q1', submissionA: submissions[3 * 4].id, submissionB: submissions[3 * 17].id, score: 0.78, status: 'open' },
    { id: 'flg3', stageId: 'stg1', questionId: 'q2', submissionA: submissions[3 * 6 + 1].id, submissionB: submissions[3 * 11 + 1].id, score: 0.64, status: 'cleared' },
  ]

  // Plausible solutions, so code can be compared side by side. Flagged pairs share one with names swapped.
  const SOLUTIONS: Record<string, string[]> = {
    q1: [
      'function solve(numbers) {\n  let total = 0\n  for (const n of numbers) {\n    if (n % 2 === 0) total += n\n  }\n  return total\n}\n',
      'function solve(numbers) {\n  return numbers.filter((n) => n % 2 === 0).reduce((a, b) => a + b, 0)\n}\n',
      'function solve(numbers) {\n  let sum = 0\n  for (let i = 0; i < numbers.length; i++) {\n    if (numbers[i] % 2 == 0) {\n      sum = sum + numbers[i]\n    }\n  }\n  return sum\n}\n',
    ],
    q2: [
      'function solve(text) {\n  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, "")\n  return clean === clean.split("").reverse().join("")\n}\n',
      'function solve(text) {\n  const s = text.toLowerCase().replace(/[^a-z0-9]/g, "")\n  let i = 0\n  let j = s.length - 1\n  while (i < j) {\n    if (s[i] !== s[j]) return false\n    i++\n    j--\n  }\n  return true\n}\n',
    ],
    q3: [
      'function solve(entries) {\n  let best = entries[0]\n  for (const e of entries) {\n    if (e.score > best.score) best = e\n  }\n  return best.name\n}\n',
      'function solve(entries) {\n  return entries.reduce((top, e) => (e.score > top.score ? e : top)).name\n}\n',
      'function solve(entries) {\n  let max = -Infinity\n  let name = ""\n  for (const entry of entries) {\n    if (entry.score > max) {\n      max = entry.score\n      name = entry.name\n    }\n  }\n  return name\n}\n',
    ],
  }
  submissions.forEach((x, i) => {
    const v = SOLUTIONS[x.questionId]
    if (v) x.sourceCode = v[(i * 7 + Math.floor(i / 3)) % v.length]
  })
  for (const f of flags.filter((x) => x.status === 'open')) {
    const A = submissions.find((x) => x.id === f.submissionA)!
    const B = submissions.find((x) => x.id === f.submissionB)!
    B.sourceCode = A.sourceCode.replace(/\btotal\b/g, 'result').replace(/\bbest\b/g, 'winner').replace(/\bclean\b/g, 'cleaned').replace(/\be\b/g, 'item').replace(/\bn\b/g, 'value')
  }

  const projects: Project[] = teams.flatMap((t, ti) => {
    const out: Project[] = [
      { id: `prj2-${t.id}`, stageId: 'stg2', teamId: t.id, title: `${pick(['Clinic queue', 'Solar share', 'Bus tracker', 'Study buddy', 'Water watch', 'Food rescue', 'Safe route', 'Lab notes'])} ${pick(['app', 'platform', 'kit', 'assistant'])}`, summary: 'A short proposal describing the problem, the people it affects and the planned build.', link: 'https://example.com/proposal', submittedAt: at(-15, 18) },
    ]
    if (ti % 7 !== 3) out.push({ id: `prj3-${t.id}`, stageId: 'stg3', teamId: t.id, title: out[0].title, summary: 'Working prototype with a recorded demo and source repository.', link: 'https://example.com/prototype', submittedAt: at(-1, 20) })
    return out
  })

  // Attendance for past sessions and today's session so far.
  const attendance: Attendance[] = []
  let atIdx = 0
  const active = memberships.filter((m) => !m.leftOn)
  for (const ses of sessions) {
    const start = new Date(ses.startsAt).getTime()
    if (start > now) continue
    for (const m of active) {
      const roll = r()
      const isToday = start > now - day
      if (isToday && roll > 0.62) continue
      atIdx++
      attendance.push({
        id: `att${atIdx}`,
        sessionId: ses.id,
        participantId: m.participantId,
        method: roll < 0.85 ? 'qr' : 'manual',
        status: roll < 0.86 ? 'present' : roll < 0.93 ? 'late' : roll < 0.97 ? 'absent' : 'excused',
        recordedAt: new Date(start + int(0, 50) * 60_000).toISOString(),
        recordedBy: 'per-o1',
      })
    }
  }

  const memberChanges: MemberChange[] = [
    { id: 'mc1', teamId: teams[4].id, outParticipantId: outM.participantId, inName: `${replacement.firstName} ${replacement.lastName}`, inGrade: 'Grade 12', reason: 'Moved to another school.', status: 'approved', requestedAt: at(-13), requestedBy: 'per-c5', decidedBy: 'per-o1' },
    { id: 'mc2', teamId: teams[0].id, outParticipantId: memberships.find((m) => m.teamId === teams[0].id && !m.isLead)!.participantId, inName: 'Vihan Abeysekera', inGrade: 'Grade 11', reason: 'Exam clash on finale day.', status: 'pending', requestedAt: at(-1, 16), requestedBy: 'per-c1' },
    { id: 'mc3', teamId: teams[9].id, outParticipantId: memberships.find((m) => m.teamId === teams[9].id && !m.isLead)!.participantId, inName: 'Ruvini Mendis', inGrade: 'Grade 12', reason: 'Medical leave for six weeks.', status: 'pending', requestedAt: at(0, 7, 20), requestedBy: 'per-c10' },
  ]

  const lockedEval = evaluations.find((e) => e.status === 'locked')!
  const lockedEval2 = evaluations.filter((e) => e.status === 'locked')[8]
  const corrections: MarkCorrection[] = [
    { id: 'cor1', evaluationId: lockedEval.id, criterionId: 'stg2c2', from: lockedEval.scores['stg2c2'], to: Math.min(10, lockedEval.scores['stg2c2'] + 1.5), reason: 'Missed the appendix with user interviews when marking.', status: 'pending', requestedBy: assignments.find((a) => a.id === lockedEval.assignmentId)!.judgeId, requestedAt: at(-1, 10) },
    { id: 'cor2', evaluationId: lockedEval2.id, criterionId: 'stg2c4', from: lockedEval2.scores['stg2c4'], to: Math.max(0, lockedEval2.scores['stg2c4'] - 1), reason: 'Typed the wrong value, the sheet said one less.', status: 'pending', requestedBy: assignments.find((a) => a.id === lockedEval2.assignmentId)!.judgeId, requestedAt: at(0, 8, 5) },
  ]

  const announcements: Announcement[] = [
    { id: 'an1', competitionId: comp.id, title: 'Prototype days are here', body: 'Bring your laptop, charger and digital ID. Check in opens 30 minutes before your slot.', at: at(-1, 18), audience: 'participants' },
    { id: 'an2', competitionId: comp.id, title: 'Judging window open', body: 'Prototype marking is open until the end of the Kurunegala day. Save drafts as you go.', at: at(-1, 8), audience: 'judges' },
    { id: 'an3', competitionId: comp.id, title: 'Coding round results released', body: 'Coding round marks are now visible in the participant portal.', at: at(-16, 12), audience: 'everyone' },
  ]

  const users: AppUser[] = [
    ...organizers.map((p) => ({ id: `u-${p.id}`, personId: p.id, role: p.role })),
    ...judges.map((p) => ({ id: `u-${p.id}`, personId: p.id, role: p.role })),
    ...coordinators.map((p) => ({ id: `u-${p.id}`, personId: p.id, role: p.role })),
    ...participants.map((p) => ({ id: `u-${p.id}`, personId: p.id, role: p.role })),
  ]

  const audit: AuditEntry[] = [
    { id: 'au1', at: at(-16, 12), actorId: 'per-o1', action: 'Released results', entity: 'stage', entityId: 'stg1', before: { releaseStatus: 'hidden' }, after: { releaseStatus: 'released' } },
    { id: 'au2', at: at(-13, 11), actorId: 'per-o1', action: 'Approved member change', entity: 'member_change', entityId: 'mc1' },
    { id: 'au3', at: at(-7, 16), actorId: 'per-o1', action: 'Locked evaluations', entity: 'stage', entityId: 'stg2', reason: 'Judging window closed' },
    { id: 'au4', at: at(-1, 10), actorId: corrections[0].requestedBy, action: 'Requested mark correction', entity: 'mark_correction', entityId: 'cor1', reason: corrections[0].reason },
    { id: 'au5', at: at(0, 8, 5), actorId: corrections[1].requestedBy, action: 'Requested mark correction', entity: 'mark_correction', entityId: 'cor2', reason: corrections[1].reason },
  ]

  const pastEditions: PastEdition[] = [
    {
      id: 'pe2', name: 'Spring Hackathon 2026', year: 2026, edition: 2, teams: 28, institutions: 11,
      winners: [
        { category: 'Health and wellbeing', team: 'Team Meridian', institution: 'Hillcrest International School' },
        { category: 'Clean energy', team: 'Team Voltaire', institution: 'Riverbend Academy' },
        { category: 'Smart cities', team: 'Grid Runners', institution: 'Lakeside College' },
        { category: 'Learning and education', team: 'Team Inkwell', institution: 'St. Alden College' },
      ],
    },
    {
      id: 'pe1', name: 'Spring Hackathon 2025', year: 2025, edition: 1, teams: 19, institutions: 8,
      winners: [
        { category: 'Health and wellbeing', team: 'Team Pulse', institution: 'Northgate Academy' },
        { category: 'Clean energy', team: 'Sunseekers', institution: 'Harbour View College' },
        { category: 'Smart cities', team: 'Team Waypoint', institution: 'Westwood College' },
      ],
    },
  ]

  return {
    version: SEED_VERSION,
    organizations: [org],
    competitions: [comp],
    categories,
    stages,
    criteria,
    questions,
    sessions,
    venues,
    institutions,
    teams,
    memberships,
    organizers,
    participants,
    coordinators,
    judges,
    users,
    conflicts,
    assignments,
    evaluations,
    corrections,
    memberChanges,
    projects,
    submissions,
    flags,
    attendance,
    awards: [] as Award[],
    announcements,
    audit,
    pastEditions,
  }
}
