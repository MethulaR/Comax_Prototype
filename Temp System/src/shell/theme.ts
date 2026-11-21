import { useCallback, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'
const listeners = new Set<() => void>()
const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

export function setTheme(t: Theme) {
  const root = document.documentElement
  root.classList.add('theme-switching')
  root.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0c0a0b' : '#F2F2F5')
  try {
    localStorage.setItem('comax.theme', t)
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
  setTimeout(() => root.classList.remove('theme-switching'), 600)
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    read,
  )
  const toggle = useCallback(() => {
    const next = read() === 'dark' ? 'light' : 'dark'
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => setTheme(next))
    else setTheme(next)
  }, [])
  return [theme, toggle]
}
