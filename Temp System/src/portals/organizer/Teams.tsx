import { ArrowRight, Check, ChevronRight, Crown, Mail, Search, Shuffle, UserMinus, UserPlus, UserRoundCog, Users, X } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import { fmtDate, fullName, num, pct, relTime } from '../../lib/format'
import { Avatar, Badge, Bar, Empty, PageHeader, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'
import { CatChip, SortTh, type SortState } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

type Tab = 'teams' | 'allocation' | 'changes'

export function Teams() {
  const { d } = usePortal()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'teams'
  const openTeam = params.get('team')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [busy, setBusy] = useState<string | null>(null)
  const [sort, setSort] = useState<SortState>({ k: 'name', dir: 1 })
  const island = useIsland()
  if (!d) return <PageSkeleton />
  const { b } = d
  const setTab = (t: Tab) => setParams(t === 'teams' ? {} : { tab: t })
  const pendingChanges = b.memberChanges.filter((m) => m.status === 'pending')

  const teams = b.teams
    .filter((t) => cat === 'all' || (cat === 'none' ? !t.allocatedCategoryId : t.allocatedCategoryId === cat))
    .filter((t) => !q || `${t.name} ${d.inst(t.institutionId)?.name}`.toLowerCase().includes(q.toLowerCase()))
  const key = (t: (typeof teams)[number]): string | number =>
    sort.k === 'total' ? (d.standing(t.id)?.total ?? -1) : sort.k === 'category' ? (d.cat(t.allocatedCategoryId)?.name ?? 'zzz') : t.name.replace(/^Team /, '')
  const sorted = [...teams].sort((a, z) => {
    const x = key(a)
    const y = key(z)
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir
  })

  return (
    <>
      <PageHeader eyebrow="Teams and categories" title="Teams">
        Every team, its members with full change history, and where each one sits by category.
      </PageHeader>
      <div className="toolbar">
        <Segmented
          label="View"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'teams', label: 'All teams', count: b.teams.length },
            { value: 'allocation', label: 'Category allocation' },
            { value: 'changes', label: 'Member changes', count: pendingChanges.length },
          ]}
        />
      </div>

      {tab === 'teams' && (
        <Section className="glass card">
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <label className="input-wrap">
              <Search />
              <input className="input" placeholder="Search teams or institutions" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select className="select" style={{ width: 'auto' }} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
              <option value="all">All categories</option>
              {b.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="none">Not allocated</option>
            </select>
          </div>
          {teams.length === 0 ? (
            <Empty icon={<Search />} title="No teams match" action={<Button size="sm" onClick={() => { setQ(''); setCat('all') }}>Clear filters</Button>}>
              Try another name, or show every category.
            </Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <SortTh sort={sort} k="name" onSort={setSort}>Team</SortTh>
                    <SortTh sort={sort} k="category" onSort={setSort}>Category</SortTh>
                    <th>Members</th>
                    <th>Status</th>
                    <SortTh sort={sort} k="total" onSort={setSort} num>Total</SortTh>
                  </tr>
                </thead>
                <motion.tbody layout>
                  {sorted.map((t) => {
                    const members = d.members(t.id)
                    const s = d.standing(t.id)
                    const noConsent = members.filter((m) => m.isMinor && !m.guardianConsent).length
                    const changing = pendingChanges.some((c) => c.teamId === t.id)
                    return (
                      <motion.tr layout="position" transition={spring.ui} key={t.id} className="row-link" tabIndex={0} onClick={() => setParams({ team: t.id })} onKeyDown={(e) => e.key === 'Enter' && setParams({ team: t.id })}>
                        <td>
                          <span className="row">
                            <Avatar name={t.name} size={32} />
                            <span style={{ display: 'grid' }}>
                              <strong style={{ fontWeight: 600 }}>{t.name}</strong>
                              <small className="faint">{d.inst(t.institutionId)?.name}</small>
                            </span>
                          </span>
                        </td>
                        <td>
                          <CatChip cat={d.cat(t.allocatedCategoryId)} />
                        </td>
                        <td>
                          <span className="avatar-stack" title={members.map((m) => fullName(m)).join(', ')}>
                            {members.map((m) => (
                              <Avatar key={m.id} person={m} size={26} />
                            ))}
                          </span>
                        </td>
                        <td>
                          <span className="row wrap" style={{ gap: 4 }}>
                            {s?.isFinalist && <Badge tone="maroon">Finalist</Badge>}
                            {changing && <Badge tone="blue">Change requested</Badge>}
                            {noConsent > 0 && <Badge tone="amber">{noConsent} without consent</Badge>}
                            {!s?.isFinalist && !changing && !noConsent && <span className="faint">All good</span>}
                          </span>
                        </td>
                        <td className="num">
                          <strong>{num(s?.total)}</strong>
                        </td>
                      </motion.tr>
                    )
                  })}
                </motion.tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {tab === 'allocation' && <Allocation d={d} />}

      {tab === 'changes' && (
        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Member change requests</h3>
              <p>Coordinators ask, you decide. Approved changes keep the old member in the team history and off the certificates.</p>
            </div>
          </div>
          {b.memberChanges.length === 0 ? (
            <Empty icon={<Users />} title="No requests" />
          ) : (
            <div className="list">
              <AnimatePresence initial={false}>
                {[...b.memberChanges]
                  .sort((a, z) => Number(z.status === 'pending') - Number(a.status === 'pending') || z.requestedAt.localeCompare(a.requestedAt))
                  .map((mc) => {
                    const out = d.person(mc.outParticipantId)
                    const team = d.team(mc.teamId)
                    return (
                      <motion.div key={mc.id} layout className="list-row" style={{ flexWrap: 'wrap' }}>
                        <Avatar name={team?.name ?? ''} size={36} />
                        <div className="grow" style={{ display: 'grid', gap: 4, minWidth: 220 }}>
                          <strong style={{ fontWeight: 600 }}>{team?.name}</strong>
                          <span className="row wrap" style={{ gap: 8, fontSize: 13.5 }}>
                            <span className="row" style={{ gap: 4, color: 'var(--red)' }}>
                              <UserMinus size={14} /> {fullName(out)}
                            </span>
                            <ArrowRight size={14} className="faint" />
                            <span className="row" style={{ gap: 4, color: 'var(--green)' }}>
                              <UserPlus size={14} /> {mc.inName}, {mc.inGrade}
                            </span>
                          </span>
                          <span className="faint" style={{ fontSize: 12.5 }}>
                            “{mc.reason}” Asked {relTime(mc.requestedAt)}.
                          </span>
                        </div>
                        {mc.status === 'pending' ? (
                          <div className="row" style={{ gap: 6 }}>
                            <Button size="sm" variant="ghost" icon={<X />} disabled={!!busy} onClick={async () => {
                              setBusy(mc.id)
                              await island.run(data.decideMemberChange(mc.id, false), 'Request rejected')
                              setBusy(null)
                            }}>
                              Reject
                            </Button>
                            <Button size="sm" variant="primary" icon={<Check />} loading={busy === mc.id} onClick={async () => {
                              setBusy(mc.id)
                              await island.run(data.decideMemberChange(mc.id, true), 'Member change approved', `${mc.inName} joined ${team?.name}.`)
                              setBusy(null)
                            }}>
                              Approve
                            </Button>
                          </div>
                        ) : (
                          <Badge tone={mc.status === 'approved' ? 'green' : 'red'} dot>
                            {mc.status === 'approved' ? 'Approved' : 'Rejected'}
                          </Badge>
                        )}
                      </motion.div>
                    )
                  })}
              </AnimatePresence>
            </div>
          )}
        </Section>
      )}

      <TeamSheet d={d} teamId={openTeam} onClose={() => setParams(tab === 'teams' ? {} : { tab })} />
    </>
  )
}

function Allocation({ d }: { d: Derived }) {
  const island = useIsland()
  const [running, setRunning] = useState(false)
  const { b } = d
  const cols = [...b.categories.map((c) => ({ id: c.id, cat: c })), { id: 'none', cat: undefined }]
  return (
    <Section className="glass card">
      <div className="card-head">
        <div>
          <h3>Category allocation</h3>
          <p>Teams are placed by their ranked preferences, earliest registration first, without passing any cap. Move a team by hand with its menu.</p>
        </div>
        <Button
          variant="primary"
          icon={<Shuffle />}
          loading={running}
          onClick={async () => {
            setRunning(true)
            await island.run(data.allocateCategories(b.competition.id), (n) => (n ? `Allocation done, ${n} teams moved` : 'Allocation done, nothing changed'))
            setRunning(false)
          }}
        >
          Run allocation
        </Button>
      </div>
      <LayoutGroup>
        <div className="alloc">
          {cols.map((col) => {
            const teams = b.teams.filter((t) => (t.allocatedCategoryId ?? 'none') === col.id)
            if (col.id === 'none' && !teams.length) return null
            const over = col.cat && teams.length > col.cat.cap
            return (
              <div key={col.id} className="alloc-col" style={col.cat ? { ['--hue' as string]: col.cat.hue } : undefined}>
                <div className="alloc-head">
                  <strong>{col.cat?.name ?? 'Not allocated'}</strong>
                  <span className={over ? 'badge badge--red' : 'badge'}>{col.cat ? `${teams.length} / ${col.cat.cap}` : teams.length}</span>
                </div>
                <div className="alloc-list">
                  {teams.map((t) => {
                    const rank = t.preferences.indexOf(t.allocatedCategoryId ?? '') + 1
                    return (
                      <motion.div key={t.id} layoutId={`alloc-${t.id}`} transition={spring.sheet} className="alloc-team">
                        <Avatar name={t.name} size={24} />
                        <span className="grow">{t.name}</span>
                        {rank > 0 && <span className={rank === 1 ? 'pref pref--1' : 'pref'}>#{rank}</span>}
                        <select
                          aria-label={`Move ${t.name}`}
                          className="alloc-move"
                          value={t.allocatedCategoryId ?? ''}
                          onChange={(e) => island.run(data.setTeamCategory(t.id, e.target.value || undefined), `${t.name} moved`)}
                        >
                          {b.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                          <option value="">Not allocated</option>
                        </select>
                      </motion.div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </LayoutGroup>
      <p className="faint" style={{ fontSize: 12.5, marginTop: 14 }}>
        #1 means the team got its first choice. {b.teams.filter((t) => t.preferences[0] === t.allocatedCategoryId).length} of {b.teams.length} teams have their first choice.
      </p>
    </Section>
  )
}

function TeamSheet({ d, teamId, onClose }: { d: Derived; teamId: string | null; onClose: () => void }) {
  const t = teamId ? d.team(teamId) : undefined
  const history = t ? d.b.memberships.filter((m) => m.teamId === t.id) : []
  const s = t ? d.standing(t.id) : undefined
  const active = history.filter((m) => !m.leftOn).map((m) => m.participantId)
  const pastSessions = d.b.sessions.filter((x) => new Date(x.startsAt).getTime() < Date.now())
  const here = d.b.attendance.filter((a) => active.includes(a.participantId) && pastSessions.some((x) => x.id === a.sessionId) && (a.status === 'present' || a.status === 'late')).length
  const expected = active.length * pastSessions.length
  const coord = t ? d.b.coordinators.find((c) => c.institutionId === t.institutionId) : undefined
  const pending = t ? d.b.memberChanges.filter((m) => m.teamId === t.id && m.status === 'pending') : []
  return (
    <Sheet open={!!t} onClose={onClose} title={t?.name ?? ''} subtitle={t ? `${d.inst(t.institutionId)?.name}, registered ${fmtDate(t.createdAt)}` : ''}>
      {t && (
        <>
          <div className="row wrap">
            <CatChip cat={d.cat(t.allocatedCategoryId)} />
            {s?.isFinalist && <Badge tone="maroon">Finalist</Badge>}
          </div>
          <div className="sheet-stats">
            <div>
              <small>Qualifying total</small>
              <strong className="tabular">{num(s?.total)}</strong>
            </div>
            <div>
              <small>Rank in category</small>
              <strong className="tabular">{s?.total ? `#${s.categoryRank}` : num(null)}</strong>
            </div>
            <div>
              <small>Attendance</small>
              <strong className="tabular">{expected ? `${pct(here, expected)}%` : num(null)}</strong>
            </div>
          </div>
          {pending.map((mc) => (
            <Link key={mc.id} to="/o/teams?tab=changes" className="callout callout--maroon" style={{ alignItems: 'center' }}>
              <UserRoundCog size={18} />
              <span style={{ flex: 1 }}>
                Change requested: {fullName(d.person(mc.outParticipantId))} out, {mc.inName} in.
              </span>
              <ChevronRight size={16} />
            </Link>
          ))}
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              Members and history
            </div>
            <div className="list">
              {history.map((m) => {
                const p = d.person(m.participantId)
                return (
                  <div key={m.id} className="list-row" style={{ opacity: m.leftOn ? 0.55 : 1 }}>
                    <Avatar person={p} size={32} />
                    <div className="grow">
                      <div className="title" style={{ textDecoration: m.leftOn ? 'line-through' : undefined }}>
                        {fullName(p)} {m.isLead && <Crown size={13} style={{ display: 'inline', color: 'var(--amber)', verticalAlign: '-1px' }} />}
                      </div>
                      <div className="sub">
                        {p?.grade}. Joined {fmtDate(m.joinedOn)}
                        {m.leftOn ? `, left ${fmtDate(m.leftOn)}` : ''}
                      </div>
                    </div>
                    {p && !p.guardianConsent && !m.leftOn && <Badge tone="amber">No consent</Badge>}
                  </div>
                )
              })}
            </div>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              Stage scores
            </div>
            <div className="stack" style={{ gap: 12 }}>
              {d.b.stages.map((st) => {
                const v = s?.stageScores[st.id]
                return (
                  <div key={st.id} className="score-line">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span>{st.name}</span>
                      <strong className="tabular">
                        {num(v)} <span className="faint">/ {st.maxTotal}</span>
                      </strong>
                    </div>
                    <Bar value={v ?? 0} max={st.maxTotal} />
                  </div>
                )
              })}
            </div>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              Category preferences
            </div>
            <ol className="pref-list">
              {t.preferences.map((c, i) => (
                <li key={c}>
                  <span className={c === t.allocatedCategoryId ? 'pref pref--1' : 'pref'}>{i + 1}</span>
                  <CatChip cat={d.cat(c)} />
                </li>
              ))}
            </ol>
          </div>
          {coord && (
            <div className="list-row" style={{ background: 'var(--fill)' }}>
              <Avatar person={coord} size={32} />
              <div className="grow">
                <div className="title">{fullName(coord)}</div>
                <div className="sub">Coordinator, {coord.email}</div>
              </div>
              <a className="btn btn--glass btn--sm" href={`mailto:${coord.email}`}>
                <Mail size={14} /> Email
              </a>
            </div>
          )}
        </>
      )}
    </Sheet>
  )
}
