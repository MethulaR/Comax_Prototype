import { Building2, Check, Copy, MapPin, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { data } from '../../data'
import type { Institution, VerificationStatus } from '../../domain/types'
import { fmtDate, fullName, relTime } from '../../lib/format'
import { Avatar, Badge, Callout, Empty, PageHeader, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { Glass } from '../../ui/Glass'
import { useIsland } from '../../ui/Island'
import { listItem, listParent } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function Registrations() {
  const { d } = usePortal()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as 'institutions' | 'consent') ?? 'institutions'
  const [filter, setFilter] = useState<VerificationStatus>('pending')
  const [q, setQ] = useState('')
  const [rejecting, setRejecting] = useState<Institution | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const island = useIsland()
  if (!d) return <PageSkeleton />
  const { b } = d

  const counts = { pending: 0, verified: 0, rejected: 0 } as Record<VerificationStatus, number>
  b.institutions.forEach((i) => counts[i.status]++)
  const list = b.institutions
    .filter((i) => i.status === filter && (!q || `${i.name} ${i.city}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b2) => b2.registeredAt.localeCompare(a.registeredAt))

  const decide = async (i: Institution, status: VerificationStatus, why?: string) => {
    setBusy(i.id)
    await island.run(data.verifyInstitution(i.id, status, why), status === 'verified' ? `${i.name} verified` : `${i.name} rejected`, status === 'verified' ? 'Their coordinator can now register teams.' : undefined)
    setBusy(null)
  }

  const consentRows = b.participants
    .filter((p) => b.memberships.some((m) => m.participantId === p.id && !m.leftOn))
    .filter((p) => p.isMinor && !p.guardianConsent)

  return (
    <>
      <PageHeader eyebrow="Registration and verification" title="Registrations">
        Check every institution before it can take part, and make sure each participant under 18 has guardian consent.
      </PageHeader>

      <div className="toolbar">
        <Segmented
          label="View"
          value={tab}
          onChange={(v) => setParams(v === 'institutions' ? {} : { tab: v })}
          options={[
            { value: 'institutions', label: 'Institutions', count: counts.pending },
            { value: 'consent', label: 'Guardian consent', count: consentRows.length },
          ]}
        />
      </div>

      {tab === 'institutions' ? (
        <Section className="glass card">
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <Segmented
              label="Status"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'pending', label: 'Waiting', count: counts.pending },
                { value: 'verified', label: 'Verified', count: counts.verified },
                { value: 'rejected', label: 'Rejected', count: counts.rejected },
              ]}
            />
            <label className="input-wrap">
              <Search />
              <input className="input" placeholder="Search institutions" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>

          {list.length === 0 ? (
            <Empty icon={<ShieldCheck />} title={filter === 'pending' ? 'Nothing waiting' : 'No institutions here'}>
              {filter === 'pending' ? 'Every institution that asked to join has been checked.' : 'Try another filter.'}
            </Empty>
          ) : (
            <motion.div className="list" variants={listParent} initial="initial" animate="enter">
              <AnimatePresence initial={false}>
                {list.map((i) => {
                  const dup = i.possibleDuplicateOf ? d.inst(i.possibleDuplicateOf) : undefined
                  const teams = b.teams.filter((t) => t.institutionId === i.id).length
                  const coord = b.coordinators.find((c) => c.institutionId === i.id)
                  return (
                    <motion.div key={i.id} layout variants={listItem} exit={{ opacity: 0, x: 40, height: 0, paddingTop: 0, paddingBottom: 0 }} className="list-row" style={{ alignItems: 'flex-start', overflow: 'hidden' }}>
                      <Avatar name={i.name} size={40} />
                      <div className="grow" style={{ display: 'grid', gap: 6 }}>
                        <div className="row wrap" style={{ gap: 8 }}>
                          <strong style={{ fontWeight: 600, fontSize: 15 }}>{i.name}</strong>
                          <Badge>{i.type}</Badge>
                        </div>
                        <div className="row wrap faint" style={{ fontSize: 12.5, gap: 14 }}>
                          <span className="row" style={{ gap: 4 }}>
                            <MapPin size={13} /> {i.city}
                          </span>
                          <span>{i.contactEmail}</span>
                          <span>Asked {relTime(i.registeredAt)}</span>
                          {i.status === 'verified' && <span>{teams} teams{coord ? `, coordinator ${fullName(coord)}` : ''}</span>}
                        </div>
                        {dup && i.status === 'pending' && (
                          <Callout tone="amber" icon={<Copy />}>
                            <strong>Possible duplicate.</strong> This looks like <strong>{dup.name}</strong> ({dup.city}), verified {fmtDate(dup.registeredAt)}. Check with the school before verifying.
                          </Callout>
                        )}
                      </div>
                      {i.status === 'pending' && (
                        <div className="row" style={{ gap: 6 }}>
                          <Button size="sm" variant="ghost" icon={<X />} onClick={() => setRejecting(i)} disabled={busy === i.id}>
                            Reject
                          </Button>
                          <Button size="sm" variant="primary" icon={<Check />} loading={busy === i.id} onClick={() => decide(i, 'verified')}>
                            Verify
                          </Button>
                        </div>
                      )}
                      {i.status === 'rejected' && (
                        <Button size="sm" variant="glass" onClick={() => decide(i, 'pending')} loading={busy === i.id}>
                          Reopen
                        </Button>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </Section>
      ) : (
        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Participants under 18 without guardian consent</h3>
              <p>They cannot take part in rounds until a parent or guardian agrees. Coordinators collect consent at registration.</p>
            </div>
          </div>
          {consentRows.length === 0 ? (
            <Empty icon={<ShieldCheck />} title="Everyone has consent">
              Every active participant under 18 has guardian consent on record.
            </Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Team</th>
                    <th>Institution</th>
                    <th>Coordinator</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {consentRows.map((p) => {
                    const team = b.teams.find((t) => b.memberships.some((m) => m.teamId === t.id && m.participantId === p.id && !m.leftOn))
                    const coord = b.coordinators.find((c) => c.institutionId === p.institutionId)
                    return (
                      <tr key={p.id}>
                        <td>
                          <span className="row">
                            <Avatar person={p} size={28} />
                            {fullName(p)}
                          </span>
                        </td>
                        <td>{team?.name}</td>
                        <td>{d.inst(p.institutionId)?.name}</td>
                        <td className="muted">{coord ? fullName(coord) : 'None'}</td>
                        <td>
                          <Badge tone="amber" icon={<ShieldAlert />}>
                            Consent missing
                          </Badge>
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

      <Sheet
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={`Reject ${rejecting?.name ?? ''}`}
        subtitle="The coordinator sees this reason. It is kept in the audit log."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim()}
              onClick={async () => {
                const i = rejecting!
                setRejecting(null)
                await decide(i, 'rejected', reason.trim())
                setReason('')
              }}
            >
              Reject institution
            </Button>
          </>
        }
      >
        <Glass className="card" tone="clear" specular={false}>
          <div className="row">
            <Building2 size={18} className="faint" />
            <div>
              <strong>{rejecting?.name}</strong>
              <p className="faint" style={{ fontSize: 13 }}>
                {rejecting?.city}, {rejecting?.contactEmail}
              </p>
            </div>
          </div>
        </Glass>
        <label className="field">
          <span>Reason</span>
          <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: already registered as Lakeside College." />
        </label>
      </Sheet>
    </>
  )
}
