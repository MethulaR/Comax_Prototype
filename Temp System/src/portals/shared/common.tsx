import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Derived } from '../../domain/derive'
import type { Category, Stage } from '../../domain/types'
import { fmtDate, fmtTime, num } from '../../lib/format'
import { Avatar, Badge, CountUp, TileIcon } from '../../ui/bits'
import { Glass } from '../../ui/Glass'
import { rise } from '../../ui/motion'

export function CatChip({ cat }: { cat?: Category }) {
  if (!cat) return <span className="badge">Not allocated</span>
  return (
    <span className="cat-chip" style={{ ['--hue' as string]: cat.hue }}>
      {cat.name}
    </span>
  )
}

export function StageBadge({ d, stage }: { d: Derived; stage: Stage }) {
  const st = d.stageState(stage)
  if (st === 'open') return <Badge tone="maroon" live>Open now</Badge>
  if (st === 'upcoming') return <Badge tone="blue" dot>Opens {fmtDate(stage.opensAt)}</Badge>
  return stage.releaseStatus === 'released' ? <Badge tone="green" dot>Released</Badge> : <Badge dot>Closed</Badge>
}

export function StatTile({
  label,
  value,
  icon,
  foot,
  color,
  decimals,
  extra,
  suffix,
}: {
  label: string
  value: number
  icon: ReactNode
  foot?: ReactNode
  color?: string
  decimals?: number
  /** A small visual under the number: a split bar, a ring, a sparkline. */
  extra?: ReactNode
  suffix?: ReactNode
}) {
  return (
    <Glass as={motion.div} variants={rise} className="stat" whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <TileIcon color={color}>{icon}</TileIcon>
      </div>
      <div className="stat-value">
        <CountUp value={value} decimals={decimals} />
        {suffix && <span className="stat-suffix">{suffix}</span>}
      </div>
      {extra}
      {foot && <div className="stat-foot">{foot}</div>}
    </Glass>
  )
}

/** Thin bar split into coloured parts, for "how a total breaks down". */
export function SplitBar({ parts }: { parts: { value: number; color: string; label: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  return (
    <div className="split-bar" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(', ')}>
      {parts.map((p, i) => (
        <motion.i
          key={p.label}
          title={`${p.label}: ${p.value}`}
          style={{ background: p.color }}
          initial={{ flexGrow: 0 }}
          animate={{ flexGrow: p.value / total }}
          transition={{ delay: 0.25 + i * 0.06, type: 'spring', stiffness: 90, damping: 20 }}
        />
      ))}
    </div>
  )
}

export function TeamCell({ d, teamId, sub }: { d: Derived; teamId: string; sub?: ReactNode }) {
  const t = d.team(teamId)
  return (
    <span className="row" style={{ minWidth: 0 }}>
      <Avatar name={t?.name ?? '?'} size={30} />
      <span style={{ display: 'grid', minWidth: 0 }}>
        <strong style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t?.name ?? 'Unknown team'}</strong>
        <small className="faint" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub ?? d.inst(t?.institutionId ?? '')?.name}</small>
      </span>
    </span>
  )
}

export function Leaderboard({ d, limit = 6, stageIds }: { d: Derived; limit?: number; stageIds?: string[] }) {
  const rows = [...d.standings]
    .map((s) => ({ ...s, value: stageIds ? stageIds.reduce((acc, id) => acc + (s.stageScores[id] ?? 0), 0) : s.total }))
    .sort((a, b) => b.value - a.value || a.runtimeMs - b.runtimeMs)
    .slice(0, limit)
  return (
    <div>
      {rows.map((r, i) => (
        <motion.div key={r.teamId} layout className="lb-row" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04, type: 'spring', stiffness: 400, damping: 34 }}>
          <span className="lb-rank">{i + 1}</span>
          <Avatar name={d.team(r.teamId)?.name ?? '?'} size={34} />
          <span style={{ minWidth: 0, display: 'grid' }}>
            <strong style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.team(r.teamId)?.name}</strong>
            <small className="faint" style={{ fontSize: 12 }}>
              <CatChipInline d={d} id={r.categoryId} />
            </small>
          </span>
          <span className="lb-score">{num(Math.round(r.value * 10) / 10)}</span>
        </motion.div>
      ))}
    </div>
  )
}

function CatChipInline({ d, id }: { d: Derived; id?: string }) {
  const c = d.cat(id)
  return <>{c ? c.name : 'Not allocated'}</>
}

export interface SortState {
  k: string
  dir: 1 | -1
}

/** Table header that sorts on click; a second click flips the direction. */
export function SortTh({ sort, k, onSort, num: isNum, children }: { sort: SortState; k: string; onSort: (s: SortState) => void; num?: boolean; children: ReactNode }) {
  const on = sort.k === k
  return (
    <th className={isNum ? 'num' : undefined} aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button className={on ? 'sort-th is-on' : 'sort-th'} onClick={() => onSort({ k, dir: on ? (sort.dir === 1 ? -1 : 1) : isNum ? -1 : 1 })}>
        {children}
        <motion.span className="sort-caret" animate={{ rotate: on && sort.dir === -1 ? 180 : 0, opacity: on ? 1 : 0.35 }} transition={{ type: 'spring', stiffness: 400, damping: 28 }}>
          ↑
        </motion.span>
      </button>
    </th>
  )
}

export function SessionWhen({ startsAt, endsAt }: { startsAt: string; endsAt: string }) {
  return (
    <span className="tabular">
      {fmtDate(startsAt)}, {fmtTime(startsAt)} to {fmtTime(endsAt)}
    </span>
  )
}
