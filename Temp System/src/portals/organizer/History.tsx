import { History, Search, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { data } from '../../data'
import { useQuery } from '../../data/hooks'
import { fmtDateYear, fmtTime, fullName } from '../../lib/format'
import { Avatar, Badge, Empty, PageHeader, Section, Skeleton } from '../../ui/bits'
import { listItem, listParent } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function HistoryPage() {
  const { d } = usePortal()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as 'editions' | 'audit') ?? 'editions'
  const [q, setQ] = useState('')
  const past = useQuery('past', () => data.pastEditions())
  const audit = useQuery(d ? `audit:${d.b.competition.id}` : null, () => data.audit(d!.b.competition.id))
  if (!d) return <PageSkeleton />
  const term = q.toLowerCase()
  const editions = (past.data ?? []).filter((e) => !term || JSON.stringify(e).toLowerCase().includes(term))
  const people = [...d.b.organizers, ...d.b.judges, ...d.b.coordinators]

  return (
    <>
      <PageHeader eyebrow="Teams and history" title="History">
        Every past edition, winner and institution stays searchable, and every change in this edition is in the audit log.
      </PageHeader>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <Segmented
          label="View"
          value={tab}
          onChange={(t) => setParams(t === 'editions' ? {} : { tab: t })}
          options={[
            { value: 'editions', label: 'Past editions' },
            { value: 'audit', label: 'Audit log' },
          ]}
        />
        {tab === 'editions' && (
          <label className="input-wrap">
            <Search />
            <input className="input" placeholder="Search winners, schools, years" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        )}
      </div>

      {tab === 'editions' ? (
        <div className="stack" style={{ gap: 16 }}>
          {!past.data && <Skeleton h={220} r={28} />}
          {past.data && !editions.length && <Empty icon={<Search />} title="No matches" />}
          {editions.map((e) => (
            <Section key={e.id} className="glass card">
              <div className="card-head">
                <div>
                  <span className="eyebrow">Edition {e.edition}</span>
                  <h3 style={{ fontSize: 20, marginTop: 4 }}>{e.name}</h3>
                  <p>
                    {e.teams} teams from {e.institutions} institutions
                  </p>
                </div>
                <Badge tone="green">Completed</Badge>
              </div>
              <motion.div className="winners" variants={listParent} initial="initial" animate="enter">
                {e.winners.map((w) => (
                  <motion.div key={w.category} className="winner" variants={listItem}>
                    <Trophy size={16} />
                    <div>
                      <small>{w.category}</small>
                      <strong>{w.team}</strong>
                      <span>{w.institution}</span>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </Section>
          ))}
        </div>
      ) : (
        <Section className="glass card">
          {!audit.data ? (
            <Skeleton h={300} />
          ) : !audit.data.length ? (
            <Empty icon={<History />} title="Nothing logged yet" />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Who</th>
                    <th>What</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.data.map((e) => {
                    const who = people.find((p) => p.id === e.actorId)
                    return (
                      <tr key={e.id}>
                        <td className="tabular muted" style={{ whiteSpace: 'nowrap' }}>
                          {fmtDateYear(e.at)}, {fmtTime(e.at)}
                        </td>
                        <td>
                          <span className="row" style={{ whiteSpace: 'nowrap' }}>
                            <Avatar person={who} name={who ? undefined : 'System'} size={24} />
                            {who ? fullName(who) : 'System'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ fontWeight: 580 }}>{e.action}</strong>
                          {e.reason && <div className="faint" style={{ fontSize: 12.5 }}>{e.reason}</div>}
                        </td>
                        <td className="mono faint" style={{ fontSize: 12, maxWidth: 360 }}>
                          {e.before !== undefined && <span>{short(e.before)} → </span>}
                          {e.after !== undefined && <span>{short(e.after)}</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}
    </>
  )
}

const short = (v: unknown) => {
  const s = JSON.stringify(v)
  return s.length > 80 ? s.slice(0, 78) + '…' : s
}
