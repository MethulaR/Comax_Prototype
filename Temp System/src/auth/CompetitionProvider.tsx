import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { data } from '../data'
import { useQuery } from '../data/hooks'
import { derive, type Derived } from '../domain/derive'
import type { Competition } from '../domain/types'
import { useAuth } from './AuthProvider'

interface CompetitionState {
  competitions: Competition[]
  competitionId: string | null
  select: (id: string) => void
  d: Derived | undefined
  loading: boolean
  /** The list has loaded, so an empty list really means none. */
  ready: boolean
  error: Error | null
}

const Ctx = createContext<CompetitionState | null>(null)
const KEY = 'comax.competition'

const readPick = (who: string) => {
  try {
    return localStorage.getItem(`${KEY}.${who}`)
  } catch {
    return null
  }
}

export function CompetitionProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  // Everything here is per person: the list they may see and the competition they last chose.
  const who = session?.person.id ?? 'public'
  const list = useQuery(`competitions:${who}`, () => data.listCompetitions())
  const [picks, setPicks] = useState<Record<string, string>>({})
  const picked = picks[who] ?? readPick(who)
  const competitions = list.data ?? []
  const competitionId = competitions.find((c) => c.id === picked)?.id ?? competitions.find((c) => c.status === 'live')?.id ?? competitions[0]?.id ?? null
  const select = (id: string) => setPicks((p) => ({ ...p, [who]: id }))

  useEffect(() => {
    if (competitionId)
      try {
        localStorage.setItem(`${KEY}.${who}`, competitionId)
      } catch {
        /* ignore */
      }
  }, [competitionId, who])

  // Keyed by person so a role switch never shows another role's cached rows.
  const bundle = useQuery(competitionId ? `bundle:${competitionId}:${session?.person.id ?? 'public'}` : null, () => data.bundle(competitionId!))
  const d = useMemo(() => (bundle.data ? derive(bundle.data) : undefined), [bundle.data])

  return (
    <Ctx.Provider value={{ competitions, competitionId, select, d, loading: !bundle.data, ready: !!list.data, error: bundle.error ?? list.error }}>
      {children}
    </Ctx.Provider>
  )
}

export function useCompetition() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useCompetition outside CompetitionProvider')
  return v
}
