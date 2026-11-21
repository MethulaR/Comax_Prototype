# Connecting Supabase (do this last)

The app runs on demo data until you switch it over. Every screen talks to one interface,
`DataSource` in `src/data/source.ts`, so connecting the real database means filling in one file,
`src/data/supabase/supabaseSource.ts`. No screen changes.

## 1. Switch it on

```bash
npm install @supabase/supabase-js
```

In `.env`:

```
VITE_DATA_SOURCE=supabase
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Only the anon key goes in the browser. The service role key stays on the server.

## 2. Fill in the adapter, in this order

| Order | Methods | Tables |
| --- | --- | --- |
| 1 | `auth.*` | `auth.users`, `app_user`, `person` and its subclass tables |
| 2 | `listCompetitions`, `competitionBySlug`, `bundle` | everything listed in `CompetitionBundle` |
| 3 | organizer setup: `createCompetition`, `saveStage`, `saveCriteria`, `saveCategory`, `updateCompetition` | `competition`, `category`, `stage`, `coding_stage`, `judged_stage`, `evaluation_criterion` |
| 4 | registration: `registerInstitution`, `verifyInstitution`, `allocateCategories`, `setTeamCategory`, `setPreferences`, member changes | `institution`, `institution_registration`, `team`, `team_membership` |
| 5 | judging: assignments, `saveEvaluation`, corrections | `judge_assignment`, `conflict_of_interest`, `evaluation`, `evaluation_score`, `mark_correction` |
| 6 | results: `setStageRelease`, `publishAwards` | `result`, `final_result`, `award` |
| 7 | attendance and the rest | `attendance`, `announcement`, `audit_log`, `similarity_flag` |

Map camelCase fields in `src/domain/types.ts` to the snake_case columns. The CoMax renames from the
VisioNEX schema are: school to institution, teacher to coordinator, student to participant,
sdg_category to category (`sdg_number` to `code`), event to session, plus the new `organization` table.

## 3. Row Level Security

The mock adapter already scopes every read by role in `scopedBundle()` in
`src/data/mock/mockSource.ts`. Write the RLS policies to match it:

- **Organizer:** everything in their organization.
- **Judge:** only their own assignments and the teams in them. Chief judges also see similarity flags.
- **Coordinator:** their institution's teams, participants and attendance.
- **Participant:** their own team. Marks only for released stages.
- **Public (anon):** competition, schedule, categories, teams, and released results. No participant
  names unless the competition allows it.

Write rules to carry over (each one is tested in `src/data/mock/mockSource.test.ts`):

- **Competitions:** non-organizers only see competitions they belong to, and never drafts.
- **Teams:** participants and coordinators can only submit, rank preferences or request member changes
  for their own team or institution.
- **Rounds:** work is accepted only inside a stage's window, and finales only from finalists.
- **Judges:** a judge can only correct their own submitted marks, within the criterion's range.
  Only chief judges decide similarity flags.
- **Setup:** criteria weights must add up to 100%, and a stage must close after it opens.
- **Audit log:** every entry carries its competition, so one competition never shows another's history.
- **Privacy:** participants get their own team only, without teammates' emails. School contact
  emails go only to organizers and that school's coordinator. The public page has its own read
  (`publicBundle`) that ignores whoever is signed in on the device.

## 4. Things the mock does in the browser that move to the server

- **Scoring:** `src/domain/scoring.ts` is pure and shared. Run it in Spring Boot or a Postgres function
  when results are released, so totals cannot be changed from the client.
- **Coding round:** `src/coding/sandbox.ts` runs JavaScript in a Web Worker for the demo. Replace
  `runTests()` with a call to the API that sends code to Judge0. Hidden test cases must never reach
  the browser.
- **Audit log:** write it from a database trigger on every table that holds marks.
