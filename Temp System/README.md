# CoMax platform (temporary build)

The CoMax app: organizer, judges, participant and coordinator portals plus the public event page,
built to the CoMax brand with liquid glass surfaces and spring motion. It runs today on demo data in
the browser, and switches to Supabase with one setting when you are ready.

## Run it

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5180 and pick a demo person on the sign in screen. Each one shows a different
portal:

| Person | Portal | Try this |
| --- | --- | --- |
| Ishani Wijeratne | Organizer | Verify an institution, run category allocation, edit criteria, approve a correction, release marks |
| Nadeesha Gamage | Chief judge | Mark a team, review similarity flags |
| Malith Rodrigo | Judge | Mark a team, submit, then request a correction |
| Manori Jayawardena | Coordinator | Drag category preferences, request a member change, check students in |
| Senuri Fernando | Participant | Digital ID, practice coding questions, released marks |

The public page is at `/e/springhackathon2027`. Everything is fake data, saved in your browser.
"Reset demo" on the sign in screen or in Settings puts it back.

Other commands: `npm run build`, `npm run typecheck`, `npm test` (scoring tests).

## How it is put together

```
src/
  domain/        types, scoring (pure, tested), derived lookups
  data/
    source.ts    the DataSource interface every screen uses
    mock/        demo adapter: seed data, role scoping, audit log
    supabase/    the real adapter, stubbed until you connect it
  auth/          sign in state and the current competition
  shell/         sidebar, phone tab bar, command palette (⌘K), theme
  ui/            Glass, Button, Sheet, Segmented, Island toasts, bits
  portals/       organizer, judge, coordinator, participant, public, shared
  coding/        the in browser test runner for the coding round demo
  styles/        tokens (brand), base, components, pages
```

Rules the code keeps:

- **No fixed marking.** Stage maximums, criteria, weights, maximum marks, scoring method (average,
  chief judge only, chief judge weighted) and finalists per category are all organizer settings.
- **Role scoping.** The mock adapter hides what each role should not see, the way Row Level
  Security will: judges see only their assigned teams, participants see marks only after release.
- **Audit log.** Every write records who, what, when and why.
- **Minors.** Guardian consent is tracked, and participant names stay off the public page unless the
  organizer turns them on.

## Connecting the database (last step)

Set `VITE_DATA_SOURCE=supabase` plus the URL and anon key in `.env`, then fill in
`src/data/supabase/supabaseSource.ts`. The order, table map and RLS rules are in
[docs/SUPABASE.md](docs/SUPABASE.md). No screen needs to change.
