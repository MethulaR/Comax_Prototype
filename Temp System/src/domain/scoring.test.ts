import { describe, expect, it } from 'vitest'
import { allocateCategories, codingStageScore, evaluationTotal, judgedStageScore, rankBy, validateCriteria } from './scoring'
import type { CodingQuestion, Evaluation, EvaluationCriterion, Stage, Team } from './types'

const stage = (over: Partial<Stage> = {}): Stage => ({
  id: 's1', competitionId: 'c', name: 'Round', kind: 'judged', order: 1, opensAt: '', closesAt: '',
  maxTotal: 80, countsToFinal: true, finalistsOnly: false, scoringMethod: 'average', chiefWeight: 50,
  releaseStatus: 'hidden', ...over,
})
const crit = (id: string, weight: number, maxMark: number): EvaluationCriterion => ({ id, stageId: 's1', name: id, description: '', weight, maxMark, order: 0 })
const ev = (scores: Record<string, number>, status: Evaluation['status'] = 'submitted'): Evaluation => ({ id: Math.random().toString(), assignmentId: 'a', status, scores, comment: '', updatedAt: '' })

describe('evaluationTotal', () => {
  it('scales weighted marks to the organizer maximum', () => {
    const c = [crit('a', 60, 10), crit('b', 40, 5)]
    expect(evaluationTotal(stage(), c, { a: 10, b: 5 })).toBe(80)
    expect(evaluationTotal(stage(), c, { a: 5, b: 0 })).toBe(24)
  })
  it('clamps marks outside the range', () => {
    expect(evaluationTotal(stage({ maxTotal: 10 }), [crit('a', 100, 10)], { a: 99 })).toBe(10)
  })
})

describe('judgedStageScore', () => {
  const c = [crit('a', 100, 10)]
  it('ignores drafts', () => {
    expect(judgedStageScore(stage(), c, [{ evaluation: ev({ a: 10 }, 'draft'), isChief: false }])).toBeNull()
  })
  it('averages all judges', () => {
    const s = judgedStageScore(stage({ maxTotal: 100 }), c, [
      { evaluation: ev({ a: 10 }), isChief: true },
      { evaluation: ev({ a: 6 }), isChief: false },
    ])
    expect(s).toBe(80)
  })
  it('applies the chief judge weighting', () => {
    const s = judgedStageScore(stage({ maxTotal: 100, scoringMethod: 'chief_weighted', chiefWeight: 75 }), c, [
      { evaluation: ev({ a: 10 }), isChief: true },
      { evaluation: ev({ a: 6 }), isChief: false },
    ])
    expect(s).toBe(90)
  })
  it('uses only the chief judge when set', () => {
    const s = judgedStageScore(stage({ maxTotal: 100, scoringMethod: 'chief_only' }), c, [
      { evaluation: ev({ a: 4 }), isChief: true },
      { evaluation: ev({ a: 10 }), isChief: false },
    ])
    expect(s).toBe(40)
  })
})

describe('codingStageScore', () => {
  const q = (id: string, points: number, practice = false): CodingQuestion => ({ id, stageId: 's1', title: id, prompt: '', starter: '', points, testCases: [], practice })
  it('takes the best final submission per question and skips practice', () => {
    const r = codingStageScore(stage({ kind: 'coding', maxTotal: 50 }), [q('q1', 10), q('q2', 10), q('p', 100, true)], [
      { id: '1', stageId: 's1', teamId: 't', questionId: 'q1', language: 'javascript', sourceCode: '', passed: 5, total: 5, runtimeMs: 10, submittedAt: '', isFinal: true },
      { id: '2', stageId: 's1', teamId: 't', questionId: 'q2', language: 'javascript', sourceCode: '', passed: 1, total: 4, runtimeMs: 20, submittedAt: '', isFinal: true },
    ])
    expect(r.score).toBe(31.25)
    expect(r.runtimeMs).toBe(30)
  })
})

describe('validateCriteria', () => {
  it('needs weights to add up to 100', () => {
    expect(validateCriteria([crit('a', 50, 10)])[0].message).toMatch(/100%/)
    expect(validateCriteria([crit('a', 50, 10), crit('b', 50, 10)])).toEqual([])
  })
})

describe('rankBy', () => {
  it('gives ties the same rank', () => {
    const r = rankBy([{ v: 5 }, { v: 9 }, { v: 9 }, { v: 1 }], (x) => x.v)
    expect(r.map((x) => x.rank)).toEqual([1, 1, 3, 4])
  })
})

describe('allocateCategories', () => {
  it('respects preference order and caps, earliest first', () => {
    const t = (id: string, prefs: string[], createdAt: string): Team => ({ id, competitionId: 'c', institutionId: 'i', name: id, preferences: prefs, createdAt })
    const out = allocateCategories([t('late', ['x', 'y'], '2'), t('early', ['x', 'y'], '1')], { x: 1, y: 5 })
    expect(out).toEqual({ early: 'x', late: 'y' })
  })
})
