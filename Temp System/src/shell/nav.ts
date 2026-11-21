import {
  Award,
  Building2,
  CalendarDays,
  CodeXml,
  FlaskConical,
  Gavel,
  GitCompareArrows,
  History,
  House,
  Layers,
  LayoutDashboard,
  ListChecks,
  QrCode,
  ScanLine,
  School,
  Settings2,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../domain/types'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Shown in the phone tab bar. */
  tab?: boolean
  /** Shorter label for the phone tab bar. */
  short?: string
  chiefOnly?: boolean
  /** Participant portal: only for student accounts. */
  studentOnly?: boolean
  /** Participant portal: only for the school account (the teacher in charge). */
  schoolOnly?: boolean
  badge?: 'registrations' | 'corrections' | 'changes' | 'queue' | 'flags'
}

/** Three portals. The school account uses the Participant portal, with a My school section. */
export type Portal = 'organizer' | 'judge' | 'participant'

/** Which portal each person signs into. */
export const PORTAL: Record<Role, Portal> = {
  organizer: 'organizer',
  judge: 'judge',
  participant: 'participant',
  coordinator: 'participant',
}

export const NAV: Record<Portal, NavItem[]> = {
  organizer: [
    { to: '/o', label: 'Overview', icon: LayoutDashboard, tab: true },
    { to: '/o/registrations', label: 'Registrations', icon: Building2, badge: 'registrations', tab: true },
    { to: '/o/teams', label: 'Teams', icon: Users },
    { to: '/o/stages', label: 'Stages and scoring', icon: Layers },
    { to: '/o/judging', label: 'Judging', icon: Gavel, badge: 'corrections', tab: true },
    { to: '/o/results', label: 'Results', icon: Trophy, tab: true },
    { to: '/o/attendance', label: 'Attendance', icon: ScanLine },
    { to: '/o/history', label: 'History', icon: History },
    { to: '/o/settings', label: 'Settings', icon: Settings2 },
  ],
  judge: [
    { to: '/j', label: 'My queue', short: 'Queue', icon: ListChecks, badge: 'queue', tab: true },
    { to: '/j/corrections', label: 'Corrections', icon: GitCompareArrows, tab: true },
    { to: '/j/similarity', label: 'Similarity flags', short: 'Similarity', icon: FlaskConical, chiefOnly: true, badge: 'flags', tab: true },
  ],
  participant: [
    { to: '/p', label: 'Home', icon: House, tab: true, studentOnly: true },
    { to: '/p/rounds', label: 'Rounds', icon: CodeXml, tab: true, studentOnly: true },
    { to: '/p/id', label: 'Digital ID', short: 'ID', icon: QrCode, tab: true, studentOnly: true },
    { to: '/p/school', label: 'My school', short: 'School', icon: School, badge: 'changes', tab: true, schoolOnly: true },
    { to: '/p/schedule', label: 'Schedule', icon: CalendarDays },
    { to: '/p/results', label: 'Results', icon: Award, tab: true },
  ],
}

export const ROLE_LABEL: Record<Portal, string> = {
  organizer: 'Organizer portal',
  judge: 'Judges portal',
  participant: 'Participant portal',
}
