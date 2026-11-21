import { CalendarX, ChevronsUpDown, Globe, LogOut, Moon, Search, Sun } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { NavLink, Navigate, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { HOME, useAuth } from '../auth/AuthProvider'
import { useCompetition } from '../auth/CompetitionProvider'
import type { Judge } from '../domain/types'
import { cx } from '../lib/cx'
import { fullName } from '../lib/format'
import { Avatar, Badge, Empty, Wordmark } from '../ui/bits'
import { Glass } from '../ui/Glass'
import { page, spring } from '../ui/motion'
import { CommandPalette } from './CommandPalette'
import { NAV, PORTAL, ROLE_LABEL, type NavItem, type Portal } from './nav'
import { useTheme } from './theme'

export function AppShell({ role }: { role: Portal }) {
  const { status, session, signOut } = useAuth()
  const { d, competitions, competitionId, select, ready } = useCompetition()
  const location = useLocation()
  const outlet = useOutlet()
  const navigate = useNavigate()
  const [theme, toggleTheme] = useTheme()
  const [palette, setPalette] = useState(false)

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  useEffect(() => {
    document.querySelector('.main')?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  const isChief = session?.person.role === 'judge' && (session.person as Judge).isChief
  // The school account (teacher in charge) shares the Participant portal but sees My school instead of a student's pages.
  const isSchool = session?.person.role === 'coordinator'
  const items = useMemo(
    () => NAV[role].filter((i) => (!i.chiefOnly || isChief) && (!i.studentOnly || !isSchool) && (!i.schoolOnly || isSchool)),
    [role, isChief, isSchool],
  )

  const counts = useMemo(() => {
    if (!d || !session) return {} as Record<string, number>
    const b = d.b
    return {
      registrations: b.institutions.filter((i) => i.status === 'pending').length,
      corrections: b.corrections.filter((c) => c.status === 'pending').length,
      changes: b.memberChanges.filter((c) => c.status === 'pending').length,
      queue: b.assignments.filter((a) => d.stageState(d.stage(a.stageId)!) === 'open' && (d.evalFor(a.id)?.status ?? 'draft') === 'draft').length,
      flags: b.flags.filter((f) => f.status === 'open').length,
    } as Record<string, number>
  }, [d, session])

  if (status === 'loading') return <div className="boot" />
  if (status === 'signedOut' || !session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (PORTAL[session.person.role] !== role) return <Navigate to={HOME[session.person.role]} replace />

  const comp = competitions.find((c) => c.id === competitionId)
  const tabs = items.filter((i) => i.tab).slice(0, 5)
  const active = (i: NavItem) => (i.to.length <= 2 ? location.pathname === i.to : location.pathname.startsWith(i.to))

  return (
    <div className="shell">
      <Glass as="aside" className="sidebar" tone="default" aria-label="Main">
        <div className="sidebar-top">
          <Wordmark />
          <span className="role-chip">{ROLE_LABEL[role].replace(' portal', '')}</span>
        </div>

        <label className="comp-switch">
          <span className="comp-switch-dot" data-status={comp?.status} />
          <span className="comp-switch-text">
            <strong>{comp?.name ?? 'Loading'}</strong>
            <small>{comp ? `Edition ${comp.edition}, ${comp.status === 'live' ? 'live now' : comp.status}` : ' '}</small>
          </span>
          <ChevronsUpDown size={15} />
          <select aria-label="Competition" value={competitionId ?? ''} onChange={(e) => select(e.target.value)}>
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <LayoutGroup id="sidenav">
          <nav className="sidenav">
            {items.map((i) => {
              const on = active(i)
              const n = i.badge ? counts[i.badge] : 0
              return (
                <NavLink key={i.to} to={i.to} end={i.to.length <= 2} className={cx('sidenav-item', on && 'is-active')}>
                  {on && <motion.span layoutId="sidenav-pill" className="sidenav-pill" transition={spring.pill} />}
                  <i.icon className="sidenav-icon" />
                  <span>{i.label}</span>
                  {!!n && <span className="sidenav-count">{n}</span>}
                </NavLink>
              )
            })}
          </nav>
        </LayoutGroup>

        <div className="sidebar-foot">
          {comp && (
            <a className="sidenav-item sidenav-item--quiet" href={`/e/${comp.slug}`} target="_blank" rel="noreferrer">
              <Globe className="sidenav-icon" />
              <span>Public event page</span>
            </a>
          )}
          <div className="me">
            <Avatar person={session.person} size={34} />
            <div className="me-text">
              <strong>{fullName(session.person)}</strong>
              <small>{isChief ? 'Chief judge' : isSchool ? 'School account' : ROLE_LABEL[role].replace(' portal', '')}</small>
            </div>
            <button className="btn btn--ghost btn--icon btn--sm" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'} title="Theme">
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
            <button className="btn btn--ghost btn--icon btn--sm" onClick={() => signOut().then(() => navigate('/login'))} aria-label="Sign out" title="Sign out">
              <LogOut />
            </button>
          </div>
        </div>
      </Glass>

      {/* Phone top bar */}
      <Glass as="header" className="topbar-phone" specular={false}>
        <Wordmark size={22} />
        <div className="row" style={{ gap: 6 }}>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={() => setPalette(true)} aria-label="Search">
            <Search />
          </button>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={toggleTheme} aria-label="Theme">
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={() => signOut().then(() => navigate('/login'))} aria-label="Sign out">
            <LogOut />
          </button>
        </div>
      </Glass>

      <main className="main" id="main">
        <div className="main-top">
          <button className="search-pill glass" onClick={() => setPalette(true)}>
            <Search size={16} />
            <span>Search teams, people and pages</span>
            <span className="kbd">⌘K</span>
          </button>
          {comp?.status === 'live' && d?.currentStage && (
            <Badge tone="maroon" live>
              {d.currentStage.name} {d.stageState(d.currentStage) === 'open' ? 'live' : 'next'}
            </Badge>
          )}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={location.pathname} className="page" variants={page} initial="initial" animate="enter" exit="exit">
            {ready && !competitions.length ? (
              <Empty icon={<CalendarX />} title="No competitions yet">
                You will see a competition here once you are part of one.
              </Empty>
            ) : (
              outlet
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Phone tab bar, iOS style */}
      <Glass as="nav" className="tabbar" refract aria-label="Tabs" specular={false}>
        <LayoutGroup id="tabbar">
          {tabs.map((i) => {
            const on = active(i)
            const n = i.badge ? counts[i.badge] : 0
            return (
              <NavLink key={i.to} to={i.to} end={i.to.length <= 2} className={cx('tab', on && 'is-active')}>
                {on && <motion.span layoutId="tab-pill" className="tab-pill" transition={spring.pill} />}
                <span className="tab-icon">
                  <i.icon />
                  {!!n && <span className="tab-dot">{n}</span>}
                </span>
                <span className="tab-label">{i.short ?? i.label.split(' ')[0]}</span>
              </NavLink>
            )
          })}
        </LayoutGroup>
      </Glass>

      <CommandPalette open={palette} onClose={() => setPalette(false)} items={items} role={session.person.role} />
    </div>
  )
}
