import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { data, type SignedIn } from '../data'
import type { Role } from '../domain/types'

interface AuthState {
  status: 'loading' | 'signedOut' | 'signedIn'
  session: SignedIn | null
  signInDemo: (personId: string) => Promise<void>
  signInWithPassword: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SignedIn | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')

  const refresh = useCallback(async () => {
    const s = await data.auth.current()
    setSession(s)
    setStatus(s ? 'signedIn' : 'signedOut')
  }, [])

  useEffect(() => {
    refresh()
    return data.subscribe(refresh)
  }, [refresh])

  const value: AuthState = {
    status,
    session,
    signInDemo: async (id) => {
      await data.auth.signInDemo(id)
      await refresh()
    },
    signInWithPassword: async (e, p) => {
      await data.auth.signInWithPassword(e, p)
      await refresh()
    },
    signOut: async () => {
      await data.auth.signOut()
      await refresh()
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}

/** Where each role lands after signing in. */
export const HOME: Record<Role, string> = {
  organizer: '/o',
  judge: '/j',
  // The school account (teacher in charge) uses the Participant portal.
  coordinator: '/p/school',
  participant: '/p',
}
