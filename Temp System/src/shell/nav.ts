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
  badge?: 'registrations' | 'corrections' | 'changes' | 'queue' | 'flags'
}

export const NAV: Record<Role, NavItem[]> = {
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
  coordinator: [
    { to: '/c', label: 'Overview', icon: House, tab: true },
    { to: '/c/teams', label: 'Teams', icon: Users, badge: 'changes', tab: true },
    { to: '/c/attendance', label: 'Check in', icon: ScanLine, tab: true },
    { to: '/c/schedule', label: 'Schedule', icon: CalendarDays },
    { to: '/c/results', label: 'Results', icon: Award, tab: true },
  ],
  participant: [
    { to: '/p', label: 'Home', icon: House, tab: true },
    { to: '/p/rounds', label: 'Rounds', icon: CodeXml, tab: true },
    { to: '/p/id', label: 'Digital ID', short: 'ID', icon: QrCode, tab: true },
    { to: '/p/schedule', label: 'Schedule', icon: CalendarDays },
    { to: '/p/results', label: 'Results', icon: Award, tab: true },
  ],
}

export const ROLE_LABEL: Record<Role, string> = {
  organizer: 'Organizer portal',
  judge: 'Judges portal',
  coordinator: 'Coordinator portal',
  participant: 'Participant portal',
}
