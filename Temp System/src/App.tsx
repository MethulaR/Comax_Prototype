import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, HOME, useAuth } from './auth/AuthProvider'
import { CompetitionProvider } from './auth/CompetitionProvider'
import { Login } from './pages/Login'
import { NotFound } from './pages/NotFound'
import { JudgeCorrections } from './portals/judge/Corrections'
import { Evaluate } from './portals/judge/Evaluate'
import { JudgeQueue } from './portals/judge/Queue'
import { Similarity } from './portals/judge/Similarity'
import { Attendance } from './portals/organizer/Attendance'
import { HistoryPage } from './portals/organizer/History'
import { Judging } from './portals/organizer/Judging'
import { Overview } from './portals/organizer/Overview'
import { Registrations } from './portals/organizer/Registrations'
import { Results } from './portals/organizer/Results'
import { Settings } from './portals/organizer/Settings'
import { Stages } from './portals/organizer/Stages'
import { Teams } from './portals/organizer/Teams'
import { CodingRound } from './portals/participant/CodingRound'
import { DigitalId } from './portals/participant/DigitalId'
import { ParticipantHome } from './portals/participant/Home'
import { MySchool } from './portals/participant/MySchool'
import { Rounds } from './portals/participant/Rounds'
import { EventPage } from './portals/public/EventPage'
import { SharedResults } from './portals/shared/SharedResults'
import { Schedule } from './portals/shared/Schedule'
import { AppShell } from './shell/AppShell'
import { Ambient, RefractFilter } from './ui/Glass'
import { IslandProvider } from './ui/Island'

function Landing() {
  const { status, session } = useAuth()
  if (status === 'loading') return null
  return <Navigate to={session ? HOME[session.person.role] : '/login'} replace />
}

/** A student's own pages. The school account goes to My school instead. */
function StudentOnly({ children }: { children: React.ReactNode }) {
  const { session } = useAuth()
  return session?.person.role === 'coordinator' ? <Navigate to="/p/school" replace /> : <>{children}</>
}

/** My school is only for the school account (the teacher in charge). */
function SchoolOnly({ children }: { children: React.ReactNode }) {
  const { session } = useAuth()
  return session?.person.role === 'coordinator' ? <>{children}</> : <Navigate to="/p" replace />
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <CompetitionProvider>
            <IslandProvider>
              <Ambient />
              <RefractFilter />
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/e/:slug" element={<EventPage />} />

                <Route path="/o" element={<AppShell role="organizer" />}>
                  <Route index element={<Overview />} />
                  <Route path="registrations" element={<Registrations />} />
                  <Route path="teams" element={<Teams />} />
                  <Route path="stages" element={<Stages />} />
                  <Route path="judging" element={<Judging />} />
                  <Route path="results" element={<Results />} />
                  <Route path="attendance" element={<Attendance />} />
                  <Route path="history" element={<HistoryPage />} />
                  <Route path="settings" element={<Settings />} />
                </Route>

                <Route path="/j" element={<AppShell role="judge" />}>
                  <Route index element={<JudgeQueue />} />
                  <Route path="evaluate/:assignmentId" element={<Evaluate />} />
                  <Route path="corrections" element={<JudgeCorrections />} />
                  <Route path="similarity" element={<Similarity />} />
                </Route>

                <Route path="/p" element={<AppShell role="participant" />}>
                  <Route index element={<StudentOnly><ParticipantHome /></StudentOnly>} />
                  <Route path="rounds" element={<StudentOnly><Rounds /></StudentOnly>} />
                  <Route path="rounds/:stageId/code" element={<StudentOnly><CodingRound /></StudentOnly>} />
                  <Route path="id" element={<StudentOnly><DigitalId /></StudentOnly>} />
                  <Route path="school" element={<SchoolOnly><MySchool /></SchoolOnly>} />
                  <Route path="schedule" element={<Schedule />} />
                  <Route path="results" element={<SharedResults />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </IslandProvider>
          </CompetitionProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}
