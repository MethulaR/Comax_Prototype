import { ArrowRight, ArrowUpRight, Gavel, GraduationCap, LoaderCircle, RotateCcw, School, ShieldCheck, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { HOME, useAuth } from '../auth/AuthProvider'
import { useCompetition } from '../auth/CompetitionProvider'
import { data, type DemoAccount } from '../data'
import { useQuery } from '../data/hooks'
import type { Role } from '../domain/types'
import { Avatar, Monogram } from '../ui/bits'
import { Button } from '../ui/Button'
import { Glass } from '../ui/Glass'
import { useIsland } from '../ui/Island'
import { ease, spring } from '../ui/motion'

const ROLE_ICON: Record<Role, typeof Gavel> = { organizer: ShieldCheck, judge: Gavel, coordinator: School, participant: GraduationCap }

export function Login() {
  const { status, session, signInDemo, signInWithPassword } = useAuth()
  const { competitions } = useCompetition()
  const accounts = useQuery('demo-accounts', () => data.auth.demoAccounts())
  const [busy, setBusy] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const island = useIsland()
  const from = (location.state as { from?: string } | null)?.from

  if (status === 'signedIn' && session && !busy) return <Navigate to={from && from.startsWith(HOME[session.person.role]) ? from : HOME[session.person.role]} replace />

  const pickDemo = async (a: DemoAccount) => {
    setBusy(a.personId)
    try {
      await signInDemo(a.personId)
      island.success(`Signed in as ${a.name.split(' ')[0]}`, a.title)
      navigate(HOME[a.role])
    } catch (e) {
      island.error('Could not sign in', (e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const live = competitions.find((c) => c.status === 'live') ?? competitions[0]

  return (
    <div className="login">
      <motion.section className="login-hero" initial="initial" animate="enter" variants={{ enter: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } } }}>
        <motion.div variants={{ initial: { opacity: 0, scale: 0.8 }, enter: { opacity: 1, scale: 1, transition: spring.soft } }} className="login-mark">
          <Glass className="login-mark-glass" refract>
            <Monogram size={46} draw />
          </Glass>
        </motion.div>
        {['Run every event.', 'Score every round.', 'One platform.'].map((line, i) => (
          <motion.h1
            key={line}
            className={i === 2 ? 'login-title metal' : 'login-title'}
            variants={{ initial: { opacity: 0, y: 28, filter: 'blur(12px)' }, enter: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.9, ease } } }}
          >
            {line}
          </motion.h1>
        ))}
        <motion.p className="login-lead" variants={{ initial: { opacity: 0, y: 12 }, enter: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }}>
          Registration, teams, rounds, judging, results and attendance for hackathons and competitions, from the first sign up to the final certificate.
        </motion.p>
        {live && (
          <motion.div variants={{ initial: { opacity: 0, y: 12 }, enter: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }}>
            <Link to={`/e/${live.slug}`} className="btn btn--glass btn--lg">
              View the {live.name} public page <ArrowUpRight size={16} />
            </Link>
          </motion.div>
        )}
      </motion.section>

      <motion.div className="login-panel-wrap" initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring.sheet, delay: 0.35 }}>
        <Glass className="login-panel" tone="strong">
          <div className="login-panel-head">
            <h2>Sign in</h2>
            {data.kind === 'mock' ? (
              <p>
                Demo mode. Pick a person to see CoMax through their eyes. <Sparkles size={13} style={{ display: 'inline', verticalAlign: '-2px' }} />
              </p>
            ) : (
              <p>Use the email and password your organizer gave you.</p>
            )}
          </div>

          {data.kind === 'mock' ? (
            <div className="demo-list">
              {(accounts.data ?? Array.from({ length: 5 }, () => null)).map((a, i) =>
                a ? (
                  <motion.button
                    key={a.personId}
                    className="demo-account"
                    onClick={() => pickDemo(a)}
                    disabled={!!busy}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ ...spring.ui, delay: 0.5 + i * 0.06 }}
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Avatar name={a.name} size={40} />
                    <span className="grow">
                      <strong>{a.name}</strong>
                      <small>{a.detail}</small>
                    </span>
                    <span className="demo-role">
                      {(() => {
                        const I = ROLE_ICON[a.role]
                        return <I size={13} />
                      })()}
                      {a.title}
                    </span>
                    {busy === a.personId ? <LoaderCircle size={18} className="spin" /> : <ArrowRight size={18} className="faint" />}
                  </motion.button>
                ) : (
                  <div key={i} className="skeleton" style={{ height: 64, borderRadius: 18 }} />
                ),
              )}
            </div>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                setBusy('pw')
                try {
                  await signInWithPassword(email, password)
                } catch (err) {
                  island.error('Could not sign in', (err as Error).message)
                } finally {
                  setBusy(null)
                }
              }}
            >
              <label className="field">
                <span>Email</span>
                <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </label>
              <label className="field">
                <span>Password</span>
                <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </label>
              <Button variant="primary" size="lg" type="submit" loading={busy === 'pw'}>
                Sign in
              </Button>
            </form>
          )}

          {data.kind === 'mock' && (
            <div className="login-foot">
              <span>All names, schools and marks here are made up.</span>
              <button
                className="btn btn--ghost btn--sm"
                onClick={async () => {
                  await data.resetDemo?.()
                  island.info('Demo data reset', 'Everything is back to the starting point.')
                }}
              >
                <RotateCcw size={14} /> Reset demo
              </button>
            </div>
          )}
        </Glass>
      </motion.div>
    </div>
  )
}
