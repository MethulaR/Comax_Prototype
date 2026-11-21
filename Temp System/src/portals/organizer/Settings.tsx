import { Database, Megaphone, Plus, RotateCcw, Save, Send, Trash2, Undo2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useCompetition } from '../../auth/CompetitionProvider'
import { data } from '../../data'
import type { Announcement, Competition } from '../../domain/types'
import { relTime } from '../../lib/format'
import { Badge, Callout, PageHeader, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { spring } from '../../ui/motion'
import { Segmented, Switch } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function Settings() {
  const { d } = usePortal()
  const { select } = useCompetition()
  const island = useIsland()
  const [c, setC] = useState<Competition | null>(null)
  const [cats, setCats] = useState(d?.b.categories ?? [])
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [ann, setAnn] = useState({ title: '', body: '', audience: 'everyone' as Announcement['audience'] })

  useEffect(() => {
    if (d) {
      setC(d.b.competition)
      setCats(d.b.categories)
    }
  }, [d])

  if (!d || !c) return <PageSkeleton />
  const keys = ['name', 'tagline', 'finalistsPerCategory', 'publicShowsParticipantNames', 'status'] as const
  const dirty = keys.some((k) => c[k] !== d.b.competition[k]) || JSON.stringify(cats) !== JSON.stringify(d.b.categories)
  const discard = () => {
    setC(d.b.competition)
    setCats(d.b.categories)
  }

  const save = async () => {
    setSaving(true)
    await island.run(
      (async () => {
        await data.updateCompetition(c.id, {
          name: c.name,
          tagline: c.tagline,
          finalistsPerCategory: c.finalistsPerCategory,
          publicShowsParticipantNames: c.publicShowsParticipantNames,
          status: c.status,
        })
        for (const cat of cats) {
          const old = d.b.categories.find((x) => x.id === cat.id)
          if (!old || old.name !== cat.name || old.cap !== cat.cap || old.code !== cat.code) await data.saveCategory(cat.id.startsWith('new') ? { ...cat, id: undefined } : cat)
        }
      })(),
      'Settings saved',
    )
    setSaving(false)
  }

  return (
    <>
      <PageHeader
        eyebrow="Competition settings"
        title="Settings"
        actions={
          <>
            <Button icon={<Plus />} onClick={() => setCreating(true)}>
              New competition
            </Button>
          </>
        }
      >
        Everything here is organizer configuration. Change it any time; each change goes to the audit log.
      </PageHeader>

      <div className="split-even">
        <Section className="glass card">
          <div className="card-head">
            <h3>Competition</h3>
          </div>
          <div className="stack">
            <label className="field">
              <span>Name</span>
              <input className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
            </label>
            <label className="field">
              <span>Tagline</span>
              <input className="input" value={c.tagline} onChange={(e) => setC({ ...c, tagline: e.target.value })} />
            </label>
            <div className="field">
              <span>Status</span>
              <Segmented
                label="Status"
                value={c.status}
                onChange={(v) => setC({ ...c, status: v })}
                options={[
                  { value: 'draft', label: 'Draft' },
                  { value: 'registration', label: 'Registration' },
                  { value: 'live', label: 'Live' },
                  { value: 'completed', label: 'Completed' },
                ]}
              />
            </div>
            <label className="field">
              <span>Finalists per category</span>
              <input className="input" type="number" min={0} value={c.finalistsPerCategory} onChange={(e) => setC({ ...c, finalistsPerCategory: Math.max(0, Number(e.target.value)) })} style={{ maxWidth: 140 }} />
            </label>
            <div className="toggle-row">
              <Switch checked={c.publicShowsParticipantNames} onChange={(v) => setC({ ...c, publicShowsParticipantNames: v })} label="Show participant names publicly" />
              <span>
                Show participant names on the public page
                <small className="faint" style={{ display: 'block', fontSize: 12 }}>
                  Off by default. Many participants are under 18; teams and schools are still shown.
                </small>
              </span>
            </div>
          </div>
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Categories and caps</h3>
              <p>Tracks teams choose from, and how many each can take.</p>
            </div>
            <Button size="sm" variant="soft" icon={<Plus />} onClick={() => setCats((xs) => [...xs, { id: `new${Date.now()}`, competitionId: c.id, code: 'NEW', name: '', cap: 8, hue: (xs.length * 67 + 20) % 360 }])}>
              Add
            </Button>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <AnimatePresence initial={false}>
              {cats.map((cat) => (
                <motion.div key={cat.id} className="cat-edit" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring.ui}>
                  <span className="cat-swatch" style={{ background: `hsl(${cat.hue} 60% 50%)` }} />
                  <input className="input" style={{ width: 70 }} value={cat.code} aria-label="Code" onChange={(e) => setCats((xs) => xs.map((x) => (x.id === cat.id ? { ...x, code: e.target.value.toUpperCase().slice(0, 4) } : x)))} />
                  <input className="input" placeholder="Category name" value={cat.name} aria-label="Name" onChange={(e) => setCats((xs) => xs.map((x) => (x.id === cat.id ? { ...x, name: e.target.value } : x)))} />
                  <label className="crit-num">
                    <span>cap</span>
                    <input className="input" type="number" min={0} value={cat.cap} aria-label="Cap" onChange={(e) => setCats((xs) => xs.map((x) => (x.id === cat.id ? { ...x, cap: Number(e.target.value) } : x)))} />
                  </label>
                  {cat.id.startsWith('new') && (
                    <button className="btn btn--ghost btn--icon btn--sm" aria-label="Remove" onClick={() => setCats((xs) => xs.filter((x) => x.id !== cat.id))}>
                      <Trash2 />
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Announcements</h3>
              <p>Shown in the portals of the audience you pick.</p>
            </div>
            <Megaphone size={18} className="faint" />
          </div>
          <div className="stack">
            <input className="input" placeholder="Title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} aria-label="Title" />
            <textarea className="textarea" placeholder="Message" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} aria-label="Message" />
            <div className="row wrap" style={{ justifyContent: 'space-between' }}>
              <Segmented
                label="Audience"
                value={ann.audience}
                onChange={(v) => setAnn({ ...ann, audience: v })}
                options={[
                  { value: 'everyone', label: 'Everyone' },
                  { value: 'participants', label: 'Participants' },
                  { value: 'judges', label: 'Judges' },
                ]}
              />
              <Button
                variant="primary"
                icon={<Send />}
                disabled={!ann.title.trim() || !ann.body.trim()}
                onClick={async () => {
                  const ok = await island.run(data.postAnnouncement({ ...ann, competitionId: c.id }), 'Announcement posted')
                  if (ok !== undefined) setAnn({ title: '', body: '', audience: 'everyone' })
                }}
              >
                Post
              </Button>
            </div>
            <div className="list">
              {d.b.announcements.slice(0, 4).map((a) => (
                <div key={a.id} className="list-row">
                  <div className="grow">
                    <div className="title">{a.title}</div>
                    <div className="sub">{a.body}</div>
                  </div>
                  <Badge>{a.audience}</Badge>
                  <span className="faint" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {relTime(a.at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section className="glass card">
          <div className="card-head">
            <div>
              <h3>Data source</h3>
              <p>Where this app reads and writes.</p>
            </div>
            <Database size={18} className="faint" />
          </div>
          <div className="stack">
            <div className="row">
              <Badge tone={data.kind === 'mock' ? 'amber' : 'green'} dot>
                {data.kind === 'mock' ? 'Demo data in this browser' : 'Supabase'}
              </Badge>
            </div>
            {data.kind === 'mock' ? (
              <>
                <Callout tone="amber">
                  Changes are saved in this browser only. To connect the real database, set <code>VITE_DATA_SOURCE=supabase</code> with the project URL and anon key in <code>.env</code>, then follow <code>docs/SUPABASE.md</code>.
                </Callout>
                <Button
                  icon={<RotateCcw />}
                  onClick={async () => {
                    await data.resetDemo?.()
                    island.info('Demo data reset', 'Everything is back to the starting point.')
                  }}
                >
                  Reset demo data
                </Button>
              </>
            ) : (
              <Callout tone="green">Connected to Supabase. Row Level Security decides what each role can read and write.</Callout>
            )}
          </div>
        </Section>
      </div>

      <AnimatePresence>
        {dirty && (
          <motion.div className="save-bar save-bar--float glass" data-dirty initial={{ y: 40, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0, scale: 0.96 }} transition={spring.sheet}>
            <div className="grow row" style={{ gap: 8 }}>
              <span className="dirty-dot" /> <strong>Unsaved changes</strong>
            </div>
            <Button variant="ghost" icon={<Undo2 />} onClick={discard}>
              Discard
            </Button>
            <Button variant="primary" icon={<Save />} loading={saving} onClick={save}>
              Save changes
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <NewCompetition
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false)
          select(id)
        }}
        edition={d.b.competition.edition + 1}
      />
    </>
  )
}

function NewCompetition({ open, onClose, onCreated, edition }: { open: boolean; onClose: () => void; onCreated: (id: string) => void; edition: number }) {
  const island = useIsland()
  const year = new Date().getFullYear() + 1
  const [f, setF] = useState({ name: '', tagline: '', year, edition, startDate: `${year}-03-01`, endDate: `${year}-04-30`, finalistsPerCategory: 2 })
  const [cats, setCats] = useState([{ code: 'A', name: '', cap: 10 }])
  const [busy, setBusy] = useState(false)
  const valid = f.name.trim() && cats.every((c) => c.name.trim() && c.cap > 0)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="New competition"
      subtitle="Start a new event or edition. Add stages and criteria after."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            loading={busy}
            onClick={async () => {
              setBusy(true)
              const c = await island.run(data.createCompetition({ ...f, categories: cats }), (x) => `${x.name} created`, 'It starts as a draft.')
              setBusy(false)
              if (c) onCreated(c.id)
            }}
          >
            Create
          </Button>
        </>
      }
    >
      <label className="field">
        <span>Name</span>
        <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="For example: Autumn Quiz Cup 2027" />
      </label>
      <label className="field">
        <span>Tagline</span>
        <input className="input" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
      </label>
      <div className="form-grid">
        <label className="field">
          <span>Year</span>
          <input className="input" type="number" value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Edition</span>
          <input className="input" type="number" value={f.edition} onChange={(e) => setF({ ...f, edition: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Starts</span>
          <input className="input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
        </label>
        <label className="field">
          <span>Ends</span>
          <input className="input" type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} />
        </label>
      </div>
      <div className="field">
        <span>Categories</span>
        {cats.map((c, i) => (
          <div key={i} className="cat-edit">
            <input className="input" style={{ width: 70 }} value={c.code} aria-label="Code" onChange={(e) => setCats((xs) => xs.map((x, k) => (k === i ? { ...x, code: e.target.value.toUpperCase().slice(0, 4) } : x)))} />
            <input className="input" placeholder="Category name" value={c.name} aria-label="Name" onChange={(e) => setCats((xs) => xs.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
            <label className="crit-num">
              <span>cap</span>
              <input className="input" type="number" min={1} value={c.cap} aria-label="Cap" onChange={(e) => setCats((xs) => xs.map((x, k) => (k === i ? { ...x, cap: Number(e.target.value) } : x)))} />
            </label>
          </div>
        ))}
        <Button size="sm" variant="ghost" icon={<Plus />} onClick={() => setCats((xs) => [...xs, { code: String.fromCharCode(65 + xs.length), name: '', cap: 10 }])}>
          Add category
        </Button>
      </div>
    </Sheet>
  )
}
