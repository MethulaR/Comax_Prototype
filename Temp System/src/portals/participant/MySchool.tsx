import { ArrowRight, BadgeCheck, ChevronRight, Clock, Crown, GripVertical, Save, ShieldAlert, ShieldCheck, UserMinus, UserPlus, UserRoundCog, Users } from 'lucide-react'
import { Reorder, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import type { Coordinator, ID, Participant, Team } from '../../domain/types'
import { fmtDate, fullName, relTime } from '../../lib/format'
import { Avatar, Badge, Bar, PageHeader, Section, TileIcon } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Sheet } from '../../ui/Sheet'
import { CatChip, StatTile } from '../shared/common'
import { PageSkeleton, usePortal } from '../shared/usePortal'

/**
 * My school: the school account's view inside the Participant portal.
 * The teacher in charge signs in with the school account and manages the school's teams,
 * guardian consent and member change requests here. Students never see this page.
 */
export function MySchool() {
  const { d, me } = usePortal()
  const [params, setParams] = useSearchParams()
  const [change, setChange] = useState<Team | null>(null)
  const [consentFor, setConsentFor] = useState<Participant | null>(null)
  if (!d) return <PageSkeleton />
  const school = me as Coordinator
  const inst = d.inst(school.institutionId)
  const teams = d.b.teams.filter((t) => t.institutionId === school.institutionId)
  const focus = params.get('team')
  const people = teams.flatMap((t) => d.members(t.id))
  const minors = people.filter((p) => p.isMinor)
  const noConsent = minors.filter((p) => !p.guardianConsent)
  const changes = d.b.memberChanges.filter((m) => m.status === 'pending' && teams.some((t) => t.id === m.teamId))

  const show = (teamId: string) => {
    setParams({ team: teamId })
    document.getElementById(`team-${teamId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const consentTeam = teams.find((t) => d.members(t.id).some((p) => p.isMinor && !p.guardianConsent))
  const todo = [
    noConsent.length > 0 && consentTeam && { icon: <ShieldAlert />, color: 'var(--amber)', text: `${noConsent.length} participant${noConsent.length > 1 ? 's' : ''} need guardian consent`, sub: 'They cannot take part in rounds without it', team: consentTeam.id },
    changes.length > 0 && { icon: <UserRoundCog />, color: 'var(--blue)', text: `${changes.length} member change${changes.length > 1 ? 's are' : ' is'} waiting for an organizer`, sub: `Sent ${relTime(changes[0].requestedAt)}`, team: changes[0].teamId },
  ].filter(Boolean) as { icon: React.ReactNode; color: string; text: string; sub: string; team: string }[]

  return (
    <>
      <PageHeader
        eyebrow={`School account, ${inst?.name ?? ''}`}
        title="My school"
        actions={
          inst?.status === 'verified' ? (
            <Badge tone="green" icon={<BadgeCheck />}>
              Verified institution
            </Badge>
          ) : (
            <Badge tone="amber" icon={<Clock />}>
              Waiting for verification
            </Badge>
          )
        }
      >
        Keep your teams up to date, collect guardian consent, and ask for a member change when someone has to drop out. Every change keeps the team history.
      </PageHeader>

      <div className="grid stats-grid">
        <StatTile label="Teams" value={teams.length} icon={<Users />} foot={teams.map((t) => t.name.replace(/^Team /, '')).join(', ')} />
        <StatTile label="Participants" value={people.length} icon={<Users />} color="var(--blue)" foot={`${minors.length} under 18`} />
        <StatTile
          label="Guardian consent"
          value={minors.length - noConsent.length}
          suffix={<span className="faint">/ {minors.length}</span>}
          icon={noConsent.length ? <ShieldAlert /> : <ShieldCheck />}
          color={noConsent.length ? 'var(--amber)' : 'var(--green)'}
          extra={<Bar value={minors.length - noConsent.length} max={Math.max(minors.length, 1)} color={noConsent.length ? 'var(--amber)' : 'var(--green)'} />}
          foot={noConsent.length ? `${noConsent.length} still to collect` : 'Everyone is covered'}
        />
        <StatTile label="Member changes" value={changes.length} icon={<UserRoundCog />} color="var(--blue)" foot={changes.length ? 'Waiting for an organizer' : 'Nothing waiting'} />
      </div>

      {todo.length > 0 && (
        <Section className="glass card" style={{ marginTop: 16 }}>
          <div className="card-head">
            <div>
              <h3>To do</h3>
              <p>Things that need you.</p>
            </div>
          </div>
          <div className="list">
            {todo.map((x) => (
              <button key={x.text} className="list-row" onClick={() => show(x.team)} style={{ width: '100%', textAlign: 'left' }}>
                <TileIcon color={x.color}>{x.icon}</TileIcon>
                <div className="grow">
                  <div className="title">{x.text}</div>
                  <div className="sub">{x.sub}</div>
                </div>
                <ChevronRight size={16} className="faint" />
              </button>
            ))}
          </div>
        </Section>
      )}

      <div className="stack" style={{ gap: 16, marginTop: 16 }}>
        {teams.map((t) => (
          <TeamCard key={t.id} d={d} team={t} focused={focus === t.id} onChange={() => setChange(t)} onFocus={() => setParams({ team: t.id })} onConsent={setConsentFor} />
        ))}
      </div>
      <ChangeSheet d={d} team={change} onClose={() => setChange(null)} />
      <ConsentSheet person={consentFor} onClose={() => setConsentFor(null)} />
    </>
  )
}

function TeamCard({ d, team, focused, onChange, onFocus, onConsent }: { d: Derived; team: Team; focused: boolean; onChange: () => void; onFocus: () => void; onConsent: (p: Participant) => void }) {
  const island = useIsland()
  const [prefs, setPrefs] = useState<ID[]>(team.preferences)
  const [saving, setSaving] = useState(false)
  useEffect(() => setPrefs(team.preferences), [team.preferences])
  const dirty = prefs.join() !== team.preferences.join()
  const history = d.b.memberships.filter((m) => m.teamId === team.id)
  const requests = d.b.memberChanges.filter((m) => m.teamId === team.id)
  const locked = !!team.allocatedCategoryId

  return (
    <Section id={`team-${team.id}`} className="glass card" style={focused ? { boxShadow: 'var(--glass-shadow), 0 0 0 2px var(--accent-soft)' } : undefined} onClick={onFocus}>
      <div className="card-head">
        <div className="row">
          <Avatar name={team.name} size={44} />
          <div>
            <h3 style={{ fontSize: 18 }}>{team.name}</h3>
            <p>Registered {fmtDate(team.createdAt)}</p>
          </div>
        </div>
        <CatChip cat={d.cat(team.allocatedCategoryId)} />
      </div>
      <div className="split-even">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            Members
          </div>
          <div className="list">
            {history.map((m) => {
              const p = d.person(m.participantId)
              return (
                <div key={m.id} className="list-row" style={{ opacity: m.leftOn ? 0.5 : 1 }}>
                  <Avatar person={p} size={30} />
                  <div className="grow">
                    <div className="title" style={{ textDecoration: m.leftOn ? 'line-through' : undefined }}>
                      {fullName(p)} {m.isLead && <Crown size={12} style={{ display: 'inline', color: 'var(--amber)' }} />}
                    </div>
                    <div className="sub">
                      {p?.grade}
                      {m.leftOn ? `, left ${fmtDate(m.leftOn)}` : ''}
                    </div>
                  </div>
                  {p && p.isMinor && !m.leftOn && (
                    <button
                      className={p.guardianConsent ? 'consent-pill is-on' : 'consent-pill'}
                      onClick={(e) => {
                        e.stopPropagation()
                        onConsent(p)
                      }}
                      aria-label={p.guardianConsent ? `Guardian consent recorded for ${p.firstName}` : `Record guardian consent for ${p.firstName}`}
                    >
                      {p.guardianConsent ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                      {p.guardianConsent ? 'Consent on file' : 'Record consent'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          {requests.map((r) => (
            <div key={r.id} className="row faint" style={{ fontSize: 12.5, marginTop: 8, gap: 6 }}>
              <Badge tone={r.status === 'pending' ? 'amber' : r.status === 'approved' ? 'green' : 'red'} dot>
                {r.status === 'pending' ? 'Waiting' : r.status === 'approved' ? 'Approved' : 'Rejected'}
              </Badge>
              {fullName(d.person(r.outParticipantId))} <ArrowRight size={12} /> {r.inName}, {relTime(r.requestedAt)}
            </div>
          ))}
          <Button size="sm" variant="soft" icon={<UserPlus />} style={{ marginTop: 12 }} onClick={onChange}>
            Request a member change
          </Button>
        </div>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            Category preferences
          </div>
          {locked && <p className="faint" style={{ fontSize: 12.5, marginBottom: 8 }}>Allocation has run. Changes here apply if organizers run it again.</p>}
          <Reorder.Group axis="y" values={prefs} onReorder={setPrefs} className="pref-drag">
            {prefs.map((id, i) => (
              <Reorder.Item key={id} value={id} className="pref-item" whileDrag={{ scale: 1.03, boxShadow: '0 16px 30px -12px rgba(61,10,20,.35)' }} transition={spring.ui}>
                <GripVertical size={15} className="faint" />
                <motion.span layout className="pref pref--n">
                  {i + 1}
                </motion.span>
                <CatChip cat={d.cat(id)} />
              </Reorder.Item>
            ))}
          </Reorder.Group>
          {dirty && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 10 }}>
              <Button
                size="sm"
                variant="primary"
                icon={<Save />}
                loading={saving}
                onClick={async () => {
                  setSaving(true)
                  await island.run(data.setPreferences(team.id, prefs), 'Preferences saved')
                  setSaving(false)
                }}
              >
                Save order
              </Button>
            </motion.div>
          )}
        </div>
      </div>
    </Section>
  )
}

function ChangeSheet({ d, team, onClose }: { d: Derived; team: Team | null; onClose: () => void }) {
  const island = useIsland()
  const [out, setOut] = useState('')
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('Grade 11')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setOut('')
    setName('')
    setReason('')
  }, [team])
  const members = team ? d.members(team.id) : []
  return (
    <Sheet
      open={!!team}
      onClose={onClose}
      title="Request a member change"
      subtitle={`${team?.name ?? ''}. An organizer approves it; the person leaving stays in the history and off the certificates.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={!out || !name.trim() || !reason.trim()}
            onClick={async () => {
              setBusy(true)
              const ok = await island.run(data.requestMemberChange({ teamId: team!.id, outParticipantId: out, inName: name.trim(), inGrade: grade, reason: reason.trim() }), 'Request sent', 'Organizers will review it.')
              setBusy(false)
              if (ok !== undefined) onClose()
            }}
          >
            Send request
          </Button>
        </>
      }
    >
      <div className="field">
        <span>
          <UserMinus size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Who is leaving
        </span>
        <div className="best-grid">
          {members.map((m) => (
            <button key={m.id} className={out === m.id ? 'best is-on' : 'best'} onClick={() => setOut(m.id)} aria-pressed={out === m.id}>
              {out === m.id && <motion.span layoutId="out-ring" className="best-ring" transition={spring.pill} />}
              <Avatar person={m} size={40} />
              <span>{m.firstName}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Who is joining</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        </label>
        <label className="field">
          <span>Grade</span>
          <select className="select" value={grade} onChange={(e) => setGrade(e.target.value)}>
            {['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Grade 13'].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Reason</span>
        <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: exam clash on finale day." />
      </label>
    </Sheet>
  )
}

/** Recording consent is a legal step, so it asks the teacher in charge to confirm they hold the signed form. */
function ConsentSheet({ person, onClose }: { person: Participant | null; onClose: () => void }) {
  const island = useIsland()
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => setChecked(false), [person])
  const removing = !!person?.guardianConsent
  const go = async () => {
    if (!person) return
    setBusy(true)
    const ok = await island.run(
      data.setGuardianConsent(person.id, !removing),
      removing ? `Consent removed for ${person.firstName}` : `Consent recorded for ${person.firstName}`,
      removing ? 'They cannot take part in rounds until it is recorded again.' : 'They can take part in every round.',
    )
    setBusy(false)
    if (ok !== undefined) onClose()
  }
  return (
    <Sheet
      open={!!person}
      onClose={onClose}
      title={removing ? 'Remove guardian consent?' : 'Record guardian consent'}
      subtitle={person ? `${person.firstName} ${person.lastName}, ${person.grade}` : ''}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={removing ? 'danger' : 'primary'} disabled={!removing && !checked} loading={busy} onClick={go}>
            {removing ? 'Remove consent' : 'Record consent'}
          </Button>
        </>
      }
    >
      {removing ? (
        <p className="muted">Do this if the parent or guardian withdrew consent. The change is kept in the audit log.</p>
      ) : (
        <>
          <p className="muted">
            {person?.firstName} is under 18, so a parent or guardian has to agree before they take part. Under Sri Lanka’s Personal Data Protection Act this is recorded with your name and the time.
          </p>
          <label className="check-row">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span>I have a signed consent form from {person?.firstName}’s parent or guardian, and the school keeps it on file.</span>
          </label>
        </>
      )}
    </Sheet>
  )
}
