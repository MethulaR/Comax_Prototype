import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { spring } from './motion'

type Tone = 'success' | 'error' | 'info'
interface Toast {
  id: number
  tone: Tone
  title: string
  body?: string
}

const Ctx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})

/**
 * Notifications that grow out of a small black capsule at the top of the screen,
 * the way the iPhone's island does, then shrink back away.
 */
export function IslandProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const seq = useRef(0)

  const show = useCallback((t: Omit<Toast, 'id'>) => {
    clearTimeout(timer.current)
    setToast({ ...t, id: ++seq.current })
    timer.current = setTimeout(() => setToast(null), t.tone === 'error' ? 5200 : 3400)
  }, [])

  const Icon = toast?.tone === 'error' ? CircleAlert : toast?.tone === 'info' ? Info : CircleCheck

  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="island-host" aria-live="polite" role="status">
        <AnimatePresence mode="popLayout">
          {toast && (
            <motion.button
              key={toast.id}
              type="button"
              className={`island island--${toast.tone}`}
              onClick={() => setToast(null)}
              initial={{ width: 126, height: 36, borderRadius: 20, opacity: 0, y: -12, scale: 0.9 }}
              animate={{ width: 'auto', height: 'auto', borderRadius: 26, opacity: 1, y: 0, scale: 1 }}
              exit={{ width: 126, height: 36, borderRadius: 20, opacity: 0, y: -14, scale: 0.92, transition: { duration: 0.28 } }}
              transition={spring.island}
            >
              <motion.span className="island-inner" initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: 0.08, duration: 0.3 }}>
                <span className="island-icon">
                  <Icon />
                </span>
                <span className="island-text">
                  <strong>{toast.title}</strong>
                  {toast.body && <span>{toast.body}</span>}
                </span>
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useIsland() {
  const show = useContext(Ctx)
  return {
    success: (title: string, body?: string) => show({ tone: 'success', title, body }),
    error: (title: string, body?: string) => show({ tone: 'error', title, body }),
    info: (title: string, body?: string) => show({ tone: 'info', title, body }),
    /**
     * Runs a write and reports how it went. Resolves to undefined only on failure;
     * a write that returns nothing resolves to true, so callers can test for success.
     */
    async run<T>(p: Promise<T>, ok: string | ((v: T) => string), body?: string): Promise<(T extends void ? true : T) | undefined> {
      try {
        const v = await p
        show({ tone: 'success', title: typeof ok === 'function' ? ok(v) : ok, body })
        return (v === undefined ? true : v) as T extends void ? true : T
      } catch (e) {
        show({ tone: 'error', title: 'Could not do that', body: (e as Error).message })
        return undefined
      }
    },
  }
}
