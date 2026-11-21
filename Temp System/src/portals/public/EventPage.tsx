import { ArrowDown, ArrowRight, CalendarDays, EyeOff, Medal, Moon, Share2, ShieldCheck, Sun, Trophy } from 'lucide-react'
import { LayoutGroup, motion, useScroll, useTransform } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { data } from '../../data'
import { useQuery } from '../../data/hooks'
import { derive } from '../../domain/derive'
import { computeStandings } from '../../domain/scoring'
import type { Session } from '../../domain/types'
import { cx } from '../../lib/cx'
import { fmtDay, fmtDateYear, fmtTime, num, plural } from '../../lib/format'
import { useTheme } from '../../shell/theme'
import { Avatar, Badge, CountUp, Empty, Skeleton, Wordmark } from '../../ui/bits'
import { Glass } from '../../ui/Glass'
import { useIsland } from '../../ui/Island'
import { ease, listItem, listParent, rise, spring } from '../../ui/motion'
import { Segmented } from '../../ui/Segmented'
import { Countdown } from '../judge/Queue'
import { CatChip, StageBadge } from '../shared/common'
import { downloadIcs, Timeline } from '../shared/Schedule'

const SECTIONS = [
  { id: 'journey', label: 'Rounds' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'categories', label: 'Categories' },
  { id: 'results', label: 'Results' },
  { id: 'history', label: 'Past winners' },
] as const

/** Which section is in view: the last one whose top has passed a line a third of the way down. */
function useSpy(ids: readonly string[], ready: boolean) {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    if (!ready) return
    const onScroll = () => {
      const line = window.innerHeight * 0.33
      let current: string | null = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [ids, ready])
  return active
}

export function EventPage() {
  const { slug } = useParams()
  const island = useIsland()
  const [theme, toggleTheme] = useTheme()
  const [view, setView] = useState<'category' | 'overall'>('category')
  const comp = useQuery(`slug:${slug}`, () => data.competitionBySlug(slug!))
  const bundle = useQuery(comp.data ? `public:${comp.data.id}` : null, () => data.publicBundle(comp.data!.id))
  const past = useQuery('past', () => data.pastEditions())
  const { scrollY } = useScroll()
  const heroY = useTransform(scrollY, [0, 500], [0, 60])
  const heroO = useTransform(scrollY, [0, 320], [1, 0])

  const d = useMemo(() => (bundle.data ? derive(bundle.data) : undefined), [bundle.data])
  // Only released stages count on the public page, whoever is looking.
  const pub = useMemo(() => {
    if (!d) return undefined
    const released = d.b.stages.filter((s) => s.releaseStatus === 'released')
    const ids = new Set(released.map((s) => s.id))
    const standings = computeStandings({
      stages: released,
      criteria: d.b.criteria.filter((c) => ids.has(c.stageId)),
      questions: d.b.questions.filter((q) => ids.has(q.stageId)),
      teams: d.b.teams,
      judges: d.b.judges,
      assignments: d.b.assignments.filter((a) => ids.has(a.stageId)),
      evaluations: d.b.evaluations,
      submissions: d.b.submissions.filter((s) => ids.has(s.stageId)),
      finalistsPerCategory: d.b.competition.finalistsPerCategory,
    })
    return { released, standings, max: released.reduce((a, s) => a + s.maxTotal, 0) }
  }, [d])
  const active = useSpy(
    SECTIONS.map((s) => s.id),
    !!d,
  )

  // Keep the highlighted section link visible in the phone's scrolling row.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.public-links a.is-on')
    const row = el?.parentElement
    if (el && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' })
  }, [active])

  useEffect(() => {
    if (!comp.data) return
    const prev = document.title
    document.title = `${comp.data.name} · CoMax`
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = comp.data.tagline
    return () => {
      document.title = prev
    }
  }, [comp.data])

  if (comp.data === null)
    return (
      <div className="center-screen">
        <Empty icon={<EyeOff />} title="No event at this address" action={<Link to="/" className="btn btn--glass">Go to CoMax</Link>} />
      </div>
    )
  if (!d || !pub)
    return (
      <div className="public">
        <div style={{ maxWidth: 1100, margin: '140px auto', padding: 16, display: 'grid', gap: 16, justifyItems: 'center' }}>
          <Skeleton h={22} w={120} r={99} />
          <Skeleton h={90} w="70%" r={20} />
          <Skeleton h={22} w="40%" />
          <Skeleton h={300} r={28} />
        </div>
      </div>
    )

  const { b } = d
  const c = b.competition
  const cities = new Set(b.sessions.map((s) => b.venues.find((v) => v.id === s.venueId)?.city)).size
  const institutions = new Set(b.teams.map((t) => t.institutionId)).size
  const now = Date.now()
  const liveStage = b.stages.find((s) => d.stageState(s) === 'open')
  const nextSession = b.sessions.find((s) => +new Date(s.startsAt) > now)
  const finale = b.sessions.find((s) => s.sessionType === 'finale')
  const countdownTo: Session | undefined = finale && +new Date(finale.startsAt) > now ? finale : nextSession

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  const share = async () => {
    const url = location.href.split('#')[0]
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> }
    try {
      if (nav.share) await nav.share({ title: c.name, text: c.tagline, url })
      else {
        await navigator.clipboard.writeText(url)
        island.success('Link copied', 'Paste it anywhere to share the event.')
      }
    } catch {
      /* the person closed the share sheet */
    }
  }

  const overall = [...pub.standings].sort((a, z) => z.total - a.total).slice(0, 10)
  // Equal totals share a place.
  const place = (total: number) => pub.standings.filter((x) => x.total > total).length + 1

  return (
    <div className="public">
      <Glass as={motion.nav} className="public-nav" refract aria-label="Event">
        <Link to="/" aria-label="CoMax home" className="public-brand">
          <Wordmark size={24} />
        </Link>
        <LayoutGroup id="public-nav">
          <div className="public-links">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={cx(active === s.id && 'is-on')}
                aria-current={active === s.id ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  go(s.id)
                }}
              >
                {active === s.id && <motion.span layoutId="public-pill" className="public-pill" transition={spring.pill} />}
                <span>{s.label}</span>
              </a>
            ))}
          </div>
        </LayoutGroup>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={share} aria-label="Share this event">
            <Share2 />
          </button>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <Link to="/login" className="btn btn--primary btn--sm">
            Sign in
          </Link>
        </div>
      </Glass>

      <motion.header className="public-hero" style={{ y: heroY, opacity: heroO }}>
        <motion.div initial="initial" animate="enter" variants={{ enter: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } }} className="public-hero-inner">
          <motion.div variants={rise} className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            {c.status === 'live' ? <Badge tone="maroon" live>Live now</Badge> : <Badge>{c.status === 'completed' ? 'Completed' : 'Coming soon'}</Badge>}
            {liveStage && <Badge>{liveStage.name} in progress</Badge>}
            <Badge>Edition {c.edition}</Badge>
          </motion.div>
          <motion.h1 className="public-title metal" variants={{ initial: { opacity: 0, y: 30, filter: 'blur(14px)' }, enter: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 1, ease } } }}>
            {c.name}
          </motion.h1>
          <motion.p className="public-lead" variants={rise}>
            {c.tagline}
          </motion.p>
          <motion.p className="faint row" variants={rise} style={{ gap: 6, justifyContent: 'center' }}>
            <CalendarDays size={15} /> {fmtDateYear(c.startDate)} to {fmtDateYear(c.endDate)}
          </motion.p>
          {countdownTo && (
            <motion.div variants={rise} className="public-countdown">
              <span className="eyebrow">
                {countdownTo.title} in
              </span>
              <Countdown to={countdownTo.startsAt} />
            </motion.div>
          )}
          <motion.div variants={rise} className="row wrap" style={{ gap: 10, justifyContent: 'center' }}>
            <button className="btn btn--primary btn--lg" onClick={() => go('results')}>
              <Trophy size={17} /> See results
            </button>
            <button className="btn btn--glass btn--lg" onClick={() => go('schedule')}>
              <CalendarDays size={17} /> Schedule
            </button>
          </motion.div>
        </motion.div>
        <motion.button className="public-scroll" onClick={() => go('journey')} aria-label="Scroll to the rounds" animate={{ y: [0, 6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
          <ArrowDown size={18} />
        </motion.button>
      </motion.header>

      <main className="public-main">
        <motion.div className="public-stats" initial="initial" whileInView="enter" viewport={{ once: true, amount: 0.2 }} variants={listParent}>
          {[
            { v: b.teams.length, l: b.teams.length === 1 ? 'Team' : 'Teams' },
            { v: institutions, l: institutions === 1 ? 'Institution' : 'Institutions' },
            { v: cities, l: cities === 1 ? 'City' : 'Cities' },
            { v: b.stages.length, l: b.stages.length === 1 ? 'Round' : 'Rounds' },
          ].map((s) => (
            <Glass as={motion.div} key={s.l} variants={listItem} className="public-stat">
              <strong>
                <CountUp value={s.v} />
              </strong>
              <span>{s.l}</span>
            </Glass>
          ))}
        </motion.div>

        <Block id="journey" title="The rounds" lead="From the first line of code to the finale.">
          <div className="stage-track" style={{ ['--n' as string]: b.stages.length }}>
            {b.stages.map((s, i) => (
              <motion.div key={s.id} className="stage-node glass" data-state={d.stageState(s)} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, ...spring.sheet }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="eyebrow">Round {s.order}</span>
                  <StageBadge d={d} stage={s} />
                </div>
                <h4>{s.name}</h4>
                <small>
                  {s.kind === 'coding' ? 'Coding round' : 'Judged by a panel'}
                  {s.finalistsOnly ? ', finalists only' : ''}
                </small>
                <small className="tabular">{fmtDay(s.opensAt)}</small>
              </motion.div>
            ))}
          </div>
        </Block>

        <Block id="schedule" title="Schedule" lead={nextSession ? `Next up: ${nextSession.title}, ${fmtDay(nextSession.startsAt)} at ${fmtTime(nextSession.startsAt)}.` : 'Every session and round day.'}>
          <Timeline
            d={d}
            onAdd={(s) => {
              downloadIcs(d, s)
              island.success('Calendar file ready', `Open it to add ${s.title} to your calendar.`)
            }}
          />
        </Block>

        <Block id="categories" title="Categories" lead="Teams choose the challenge they care about.">
          <div className="cat-grid">
            {b.categories.map((cat, i) => {
              const n = b.teams.filter((t) => t.allocatedCategoryId === cat.id).length
              return (
                <Glass as={motion.div} key={cat.id} className="cat-card" style={{ ['--hue' as string]: cat.hue }} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, ...spring.sheet }} whileHover={{ y: -4 }}>
                  <span className="cat-card-code">{cat.code}</span>
                  <h3>{cat.name}</h3>
                  <p className="faint">{plural(n, 'team')}</p>
                </Glass>
              )
            })}
          </div>
        </Block>

        <Block
          id="results"
          title="Results"
          lead={pub.released.length ? `Released so far: ${pub.released.map((s) => s.name.toLowerCase()).join(' and ')}, out of ${pub.max} points.` : 'Results appear here as soon as organizers release them.'}
          aside={
            pub.released.length > 0 && (
              <Segmented
                label="Results view"
                value={view}
                onChange={setView}
                options={[
                  { value: 'category', label: 'By category' },
                  { value: 'overall', label: 'Overall' },
                ]}
              />
            )
          }
        >
          {b.awards.length > 0 && (
            <div className="award-row">
              {b.awards.map((a, i) => (
                <Glass as={motion.div} key={a.id} className="award-card" initial={{ opacity: 0, y: 20, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 24 }}>
                  <span className="medal" data-type={a.type}>
                    <Medal size={18} />
                  </span>
                  <strong>{d.team(a.teamId)?.name}</strong>
                  <small className="faint">{a.label}</small>
                </Glass>
              ))}
            </div>
          )}
          {!pub.released.length ? (
            <Glass className="card">
              <Empty icon={<EyeOff />} title="Nothing released yet">
                Marks stay private until the organizers release each round.
              </Empty>
            </Glass>
          ) : view === 'category' ? (
            <motion.div key="cat" className="cat-grid" initial="initial" animate="enter" variants={listParent}>
              {b.categories.map((cat) => {
                const rows = pub.standings.filter((s) => s.categoryId === cat.id).sort((a, z) => z.total - a.total).slice(0, 5)
                return (
                  <Glass as={motion.div} variants={listItem} key={cat.id} className="card">
                    <div className="card-head">
                      <CatChip cat={cat} />
                      <Trophy size={16} className="faint" />
                    </div>
                    {rows.map((r, i) => (
                      <div key={r.teamId} className="lb-row">
                        <span className="lb-rank">{i + 1}</span>
                        <Avatar name={d.team(r.teamId)?.name ?? ''} size={30} />
                        <span style={{ display: 'grid', minWidth: 0 }}>
                          <strong style={{ fontWeight: 600, fontSize: 14 }}>{d.team(r.teamId)?.name}</strong>
                          <small className="faint ellipsis">{d.inst(d.team(r.teamId)?.institutionId ?? '')?.name}</small>
                        </span>
                        <span className="lb-score" style={{ fontSize: 15 }}>
                          {num(r.total)}
                        </span>
                      </div>
                    ))}
                  </Glass>
                )
              })}
            </motion.div>
          ) : (
            <Glass as={motion.div} key="overall" className="card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={spring.sheet}>
              <div className="podium">
                {[overall[1], overall[0], overall[2]].map(
                  (r, i) =>
                    r && (
                      <motion.div key={r.teamId} className="podium-step" data-place={[2, 1, 3][i]} data-rank={place(r.total)} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: [0.15, 0, 0.3][i], ...spring.sheet }}>
                        <Avatar name={d.team(r.teamId)?.name ?? ''} size={[46, 56, 46][i]} />
                        <strong>{d.team(r.teamId)?.name}</strong>
                        <small className="faint ellipsis">{d.inst(d.team(r.teamId)?.institutionId ?? '')?.name}</small>
                        <div className="podium-block">
                          <span>{place(r.total)}</span>
                          <em className="tabular">{num(r.total)}</em>
                        </div>
                      </motion.div>
                    ),
                )}
              </div>
              <div className="podium-rest">
                {overall.slice(3).map((r) => (
                  <div key={r.teamId} className="lb-row">
                    <span className="lb-rank">{place(r.total)}</span>
                    <Avatar name={d.team(r.teamId)?.name ?? ''} size={30} />
                    <span style={{ display: 'grid', minWidth: 0 }}>
                      <strong style={{ fontWeight: 600, fontSize: 14 }}>{d.team(r.teamId)?.name}</strong>
                      <small className="faint">
                        <CatChipText name={d.cat(r.categoryId)?.name} />
                      </small>
                    </span>
                    <span className="lb-score" style={{ fontSize: 15 }}>
                      {num(r.total)}
                    </span>
                  </div>
                ))}
              </div>
            </Glass>
          )}
        </Block>

        <Block id="history" title="Past winners" lead="Every edition stays on record.">
          <div className="stack" style={{ gap: 14 }}>
            {(past.data ?? []).map((e) => (
              <Glass key={e.id} className="card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">Edition {e.edition}</span>
                    <h3 style={{ fontSize: 18, marginTop: 4 }}>{e.name}</h3>
                  </div>
                  <span className="faint">
                    {plural(e.teams, 'team')} from {plural(e.institutions, 'institution')}
                  </span>
                </div>
                <div className="winners">
                  {e.winners.map((w) => (
                    <div key={w.category} className="winner">
                      <Trophy size={16} />
                      <div>
                        <small>{w.category}</small>
                        <strong>{w.team}</strong>
                        <span>{w.institution}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Glass>
            ))}
          </div>
        </Block>

        <footer className="public-foot">
          <div style={{ display: 'grid', gap: 6 }}>
            <Wordmark size={22} />
            <span className="faint">Events and competitions, managed.</span>
          </div>
          <p className="public-privacy">
            <ShieldCheck size={15} />
            {c.publicShowsParticipantNames ? 'Participant names are shown with the organizer’s permission.' : 'Many participants are under 18, so only team and school names appear here.'}
          </p>
          <Link to="/login" className="btn btn--ghost btn--sm">
            Organizer sign in <ArrowRight size={14} />
          </Link>
        </footer>
      </main>
    </div>
  )
}

const CatChipText = ({ name }: { name?: string }) => <>{name ?? 'Not allocated'}</>

function Block({ id, title, lead, aside, children }: { id: string; title: string; lead: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.section id={id} className="public-block" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.7, ease }}>
      <div className="public-block-head">
        <div>
          <h2>{title}</h2>
          <p className="muted">{lead}</p>
        </div>
        {aside}
      </div>
      {children}
    </motion.section>
  )
}
