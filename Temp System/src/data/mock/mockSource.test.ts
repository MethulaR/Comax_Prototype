/**
 * The demo data source enforces the same rules the Supabase policies will. These tests pin them down.
 */
import { beforeEach, describe, expect, it } from 'vitest'

// A tiny in-memory localStorage, so the mock runs under Node.
const store = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size
  },
}

const { createMockSource } = await import('./mockSource')

const fresh = () => {
  store.clear()
  return createMockSource()
}

describe('competition visibility', () => {
  let src: ReturnType<typeof createMockSource>
  beforeEach(() => {
    src = fresh()
  })

  it('keeps draft competitions away from participants', async () => {
    await src.auth.signInDemo('per-o1')
    await src.createCompetition({ name: 'Draft Cup', tagline: '', year: 2027, edition: 1, startDate: '2027-01-01', endDate: '2027-02-01', finalistsPerCategory: 1, categories: [{ code: 'A', name: 'A', cap: 4 }] })
    expect((await src.listCompetitions()).map((c) => c.name)).toContain('Draft Cup')
    await src.auth.signInDemo('per-p1')
    expect((await src.listCompetitions()).map((c) => c.name)).toEqual(['Spring Hackathon 2027'])
  })
})

describe('write permissions', () => {
  let src: ReturnType<typeof createMockSource>
  beforeEach(() => {
    src = fresh()
  })

  it('stops a participant submitting for another team', async () => {
    await src.auth.signInDemo('per-p1')
    await expect(src.submitProject({ stageId: 'stg3', teamId: 'tm2', title: 'x', summary: '', link: 'https://example.com' })).rejects.toThrow(/own team/)
  })

  it('still lets a participant submit for their own team in an open round', async () => {
    await src.auth.signInDemo('per-p1')
    await expect(src.submitProject({ stageId: 'stg3', teamId: 'tm1', title: 'Food rescue kit', summary: '', link: 'https://example.com' })).resolves.toBe(undefined)
  })

  it('still lets a judge request a correction on their own submitted marks', async () => {
    await src.auth.signInDemo('per-j3')
    const b = await src.bundle('cmp1')
    const own = b.evaluations.find((e) => e.status === 'locked')!
    const crit = Object.keys(own.scores)[0]
    await expect(src.requestCorrection(own.id, crit, 1, 'Typed the wrong value')).resolves.toBe(undefined)
  })

  it('stops submissions before a round opens', async () => {
    await src.auth.signInDemo('per-p1')
    await expect(src.submitProject({ stageId: 'stg4', teamId: 'tm1', title: 'x', summary: '', link: 'https://example.com' })).rejects.toThrow(/not opened/)
  })

  it('stops a judge correcting another judge’s marks', async () => {
    await src.auth.signInDemo('per-j3')
    const b = await src.bundle('cmp1')
    const mine = new Set(b.assignments.map((a) => a.id))
    await src.auth.signInDemo('per-o1')
    const all = await src.bundle('cmp1')
    const theirs = all.evaluations.find((e) => e.status === 'locked' && !mine.has(e.assignmentId))!
    await src.auth.signInDemo('per-j3')
    await expect(src.requestCorrection(theirs.id, Object.keys(theirs.scores)[0], 1, 'test')).rejects.toThrow(/own marks/)
  })

  it('lets only chief judges decide similarity flags', async () => {
    await src.auth.signInDemo('per-j3')
    await expect(src.decideFlag('flg1', 'cleared')).rejects.toThrow(/chief/)
  })

  it('stops a coordinator changing another school’s team', async () => {
    await src.auth.signInDemo('per-c1')
    await expect(src.setPreferences('tm2', ['cat1', 'cat2', 'cat3', 'cat4'])).rejects.toThrow(/own team/)
  })

  it('rejects criteria whose weights do not add up to 100', async () => {
    await src.auth.signInDemo('per-o1')
    await expect(src.saveCriteria('stg2', [{ id: 'a', name: 'A', description: '', weight: 50, maxMark: 10, order: 0 }])).rejects.toThrow(/100%/)
  })
})

describe('read scoping', () => {
  it('shows a participant only their own team, without teammates’ emails', async () => {
    const src = fresh()
    await src.auth.signInDemo('per-p1')
    const b = await src.bundle('cmp1')
    const team = b.memberships.find((m) => m.participantId === 'per-p1')!.teamId
    const teamIds = new Set(b.memberships.filter((m) => m.teamId === team).map((m) => m.participantId))
    expect(b.participants.every((p) => teamIds.has(p.id))).toBe(true)
    expect(b.participants.filter((p) => p.id !== 'per-p1').every((p) => p.email === '')).toBe(true)
  })

  it('keeps school contact emails off the public page', async () => {
    const src = fresh()
    const b = await src.publicBundle('cmp1')
    expect(b.institutions.every((i) => i.contactEmail === '')).toBe(true)
  })

  it('scopes corrections and the audit log to their competition', async () => {
    const src = fresh()
    await src.auth.signInDemo('per-o1')
    const c = await src.createCompetition({ name: 'Other Cup', tagline: '', year: 2027, edition: 1, startDate: '2027-01-01', endDate: '2027-02-01', finalistsPerCategory: 1, categories: [{ code: 'A', name: 'A', cap: 4 }] })
    const b = await src.bundle(c.id)
    expect(b.corrections).toEqual([])
    const audit = await src.audit(c.id)
    expect(audit.every((e) => e.entity === 'competition' || e.entity === 'category' || !e.competitionId || e.competitionId === c.id)).toBe(true)
    expect(audit.some((e) => e.action === 'Requested mark correction')).toBe(false)
  })
})
