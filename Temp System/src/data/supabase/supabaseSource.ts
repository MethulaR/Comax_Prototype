/**
 * Supabase data source. Not wired up yet, on purpose: the database connection is the last step.
 *
 * To switch on:
 *   1. npm install @supabase/supabase-js
 *   2. set VITE_DATA_SOURCE=supabase, VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
 *   3. fill in each method below (the table each one touches is noted next to it)
 *   4. keep Row Level Security on every table; the mock adapter's scopedBundle() shows
 *      exactly what each role is expected to see
 *
 * See docs/SUPABASE.md for the full table map and the order to do it in.
 */
import type { DataSource } from '../source'

const notYet = (what: string, tables: string) => async (): Promise<never> => {
  throw new Error(`Supabase: ${what} is not connected yet (tables: ${tables}). Set VITE_DATA_SOURCE=mock to use the demo.`)
}

export function createSupabaseSource(): DataSource {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) console.warn('[CoMax] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing.')

  return {
    kind: 'supabase',
    subscribe: () => () => {},
    auth: {
      current: async () => null, // supabase.auth.getSession() then app_user + person
      demoAccounts: async () => [],
      signInDemo: notYet('demo sign in', 'none, demo only'),
      signInWithPassword: notYet('password sign in', 'auth.users, app_user, person'),
      signOut: async () => {},
    },
    listCompetitions: notYet('competitions', 'competition'),
    competitionBySlug: notYet('competition by slug', 'competition'),
    bundle: notYet('competition bundle', 'competition, category, stage, coding_stage, judged_stage, evaluation_criterion, coding_question, session, venue, institution, team, team_membership, participant, coordinator, judge, conflict_of_interest, judge_assignment, evaluation, evaluation_score, mark_correction, member_change, project, code_submission, similarity_flag, attendance, award, announcement'),
    publicBundle: notYet('public event page', 'public views over competition, session, category, team, institution and released results (anon role)'),
    pastEditions: notYet('history', 'competition, award, team, institution'),
    audit: notYet('audit log', 'audit_log'),
    createCompetition: notYet('create competition', 'competition, category'),
    updateCompetition: notYet('update competition', 'competition'),
    saveCategory: notYet('save category', 'category'),
    saveStage: notYet('save stage', 'stage, coding_stage or judged_stage'),
    saveCriteria: notYet('save criteria', 'evaluation_criterion'),
    setStageRelease: notYet('release results', 'result'),
    verifyInstitution: notYet('verify institution', 'institution_registration'),
    allocateCategories: notYet('allocate categories', 'team'),
    setTeamCategory: notYet('move team', 'team'),
    decideMemberChange: notYet('member change', 'team_membership, participant'),
    assignJudge: notYet('assign judge', 'judge_assignment'),
    unassignJudge: notYet('remove assignment', 'judge_assignment'),
    autoAssign: notYet('auto assign', 'judge_assignment'),
    decideCorrection: notYet('mark correction', 'mark_correction, evaluation_score'),
    decideFlag: notYet('similarity flag', 'similarity_flag'),
    publishAwards: notYet('awards', 'award'),
    postAnnouncement: notYet('announcement', 'announcement'),
    recordAttendance: notYet('attendance', 'attendance'),
    saveEvaluation: notYet('save marks', 'evaluation, evaluation_score'),
    requestCorrection: notYet('request correction', 'mark_correction'),
    requestMemberChange: notYet('request member change', 'member_change'),
    setPreferences: notYet('category preferences', 'team_category_preference'),
    setGuardianConsent: notYet('guardian consent', 'participant (guardian_consent)'),
    submitProject: notYet('submit project', 'project, storage bucket'),
    submitCode: notYet('submit code', 'code_submission (graded by Judge0)'),
    registerInstitution: notYet('register institution', 'institution, institution_registration'),
  }
}
