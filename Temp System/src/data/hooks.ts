import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { data } from '.'

/** Bumps whenever the data source reports a change. */
let version = 0
data.subscribe(() => {
  version++
  versionListeners.forEach((l) => l())
})
const versionListeners = new Set<() => void>()
const useDataVersion = () =>
  useSyncExternalStore(
    (l) => {
      versionListeners.add(l)
      return () => versionListeners.delete(l)
    },
    () => version,
  )

const cache = new Map<string, unknown>()

export interface QueryState<T> {
  data: T | undefined
  error: Error | null
  loading: boolean
  refresh: () => void
}

/**
 * Stale while revalidate query. Keeps showing the last value while it refreshes after a change,
 * so screens never flash back to a skeleton.
 */
export function useQuery<T>(key: string | null, fn: () => Promise<T>): QueryState<T> {
  const v = useDataVersion()
  const [, force] = useState(0)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(false)
  const fnRef = useRef(fn)
  fnRef.current = fn

  const run = useCallback(() => {
    if (!key) return
    let alive = true
    setLoading(true)
    fnRef
      .current()
      .then((val) => {
        cache.set(key, val)
        if (alive) {
          setError(null)
          force((n) => n + 1)
        }
      })
      .catch((e: Error) => alive && setError(e))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [key])

  useEffect(() => run(), [run, v])

  return { data: key ? (cache.get(key) as T | undefined) : undefined, error, loading, refresh: run }
}

/** Wraps a write with a pending flag and error capture. */
export function useMutation<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false)
  const mutate = useCallback(
    async (...args: A): Promise<R> => {
      setPending(true)
      try {
        return await fn(...args)
      } finally {
        setPending(false)
      }
    },
    [fn],
  )
  return { mutate, pending }
}
