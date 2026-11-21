import { ArrowRight, Building2, CornerDownLeft, Download, Eye, GitCompareArrows, History, Megaphone, ScanLine, Search, Shuffle, Sparkles, Users, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useCompetition } from '../auth/CompetitionProvider'
import type { Role } from '../domain/types'
import { cx } from '../lib/cx'
import { Avatar } from '../ui/bits'
import { spring } from '../ui/motion'
import type { NavItem } from './nav'

interface Hit {
  id: string
  label: string
  sub: string
  to: string
  kind: 'page' | 'team' | 'action'
  icon?: NavItem['icon']
}

const ACTIONS: Partial<Record<Role, { label: string; to: string; icon: LucideIcon }[]>> = {
  organizer: [
    { label: 'Verify institutions', to: '/o/registrations', icon: Building2 },
    { label: 'Run category allocation', to: '/o/teams?tab=allocation', icon: Shuffle },
    { label: 'Auto assign judges', to: '/o/judging', icon: Sparkles },
    { label: 'Approve mark corrections', to: '/o/judging?tab=corrections', icon: GitCompareArrows },
    { label: 'Release marks', to: '/o/results', icon: Eye },
    { label: 'Export standings', to: '/o/results', icon: Download },
    { label: 'Check in participants', to: '/o/attendance', icon: ScanLine },
    { label: 'Post an announcement', to: '/o/settings', icon: Megaphone },
    { label: 'Open the audit log', to: '/o/history?tab=audit', icon: History },
  ],
}

const TEAM_ROUTE: Partial<Record<Role, string>> = { organizer: '/o/teams?team=', coordinator: '/p/school?team=' }

export function CommandPalette({ open, onClose, items, role }: { open: boolean; onClose: () => void; items: NavItem[]; role: Role }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { d } = useCompetition()

  useEffect(() => {
    if (open) {
      setQ('')
      setI(0)
      setTimeout(() => input.current?.focus(), 30)
    }
  }, [open])

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase()
    const pages: Hit[] = items.map((n) => ({ id: n.to, label: n.label, sub: 'Page', to: n.to, kind: 'page', icon: n.icon }))
    const teamRoute = TEAM_ROUTE[role]
    const teams: Hit[] =
      d && teamRoute
        ? d.b.teams.map((t) => ({ id: t.id, label: t.name, sub: `${d.inst(t.institutionId)?.name ?? ''}${d.cat(t.allocatedCategoryId) ? `, ${d.cat(t.allocatedCategoryId)!.name}` : ''}`, to: teamRoute + t.id, kind: 'team' }))
        : []
    const actions: Hit[] = (ACTIONS[role] ?? []).map((a) => ({ id: `act:${a.label}`, label: a.label, sub: 'Quick action', to: a.to, kind: 'action', icon: a.icon }))
    const all = [...actions, ...pages, ...teams]
    if (!term) return [...actions.slice(0, 5), ...pages]
    return all.filter((h) => `${h.label} ${h.sub}`.toLowerCase().includes(term)).slice(0, 9)
  }, [q, items, d, role])

  const go = (h?: Hit) => {
    if (!h) return
    navigate(h.to)
    onClose()
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="palette-root">
          <motion.div className="sheet-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            className="palette glass glass--strong"
            initial={{ opacity: 0, scale: 0.94, y: -12, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: -8, filter: 'blur(6px)' }}
            transition={spring.ui}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setI((x) => Math.min(x + 1, hits.length - 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setI((x) => Math.max(x - 1, 0))
              }
              if (e.key === 'Enter') go(hits[i])
            }}
          >
            <div className="palette-input">
              <Search size={18} />
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setI(0)
                }}
                placeholder={TEAM_ROUTE[role] ? 'Search actions, pages and teams' : 'Search pages'}
                aria-label="Search"
              />
              <span className="kbd">esc</span>
            </div>
            <div className="palette-list" role="listbox">
              {hits.length === 0 && <p className="palette-empty">Nothing matches “{q}”.</p>}
              {hits.map((h, k) => (
                <button key={h.id} role="option" aria-selected={k === i} className={cx('palette-item', k === i && 'is-on')} onMouseMove={() => setI(k)} onClick={() => go(h)}>
                  {k === i && <motion.span layoutId="palette-hl" className="palette-hl" transition={spring.pill} />}
                  {h.kind === 'team' ? <Avatar name={h.label} size={28} /> : <span className={h.kind === 'action' ? 'palette-icon palette-icon--action' : 'palette-icon'}>{h.icon ? <h.icon size={16} /> : <Users size={16} />}</span>}
                  <span className="grow">
                    <strong>{h.label}</strong>
                    <small>{h.sub}</small>
                  </span>
                  {k === i ? <CornerDownLeft size={15} className="faint" /> : <ArrowRight size={15} className="faint" />}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
