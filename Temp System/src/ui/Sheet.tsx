import { X } from 'lucide-react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMedia } from '../lib/useMedia'
import { spring } from './motion'

interface Props {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
  width?: number
}

/**
 * Sheet that slides in from the right on wide screens and rises from the bottom on phones,
 * with drag to dismiss. Escape closes it and focus returns to where it came from.
 */
export function Sheet({ open, onClose, title, subtitle, children, footer, width = 520 }: Props) {
  const phone = useMedia('(max-width: 720px)')
  const drag = useDragControls()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close])')?.focus(), 260)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', key)
      document.documentElement.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="sheet-root">
          <motion.div className="sheet-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            className={phone ? 'sheet glass glass--strong sheet--bottom' : 'sheet glass glass--strong sheet--side'}
            style={phone ? undefined : { width }}
            initial={phone ? { y: '100%' } : { x: 40, opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
            animate={phone ? { y: 0 } : { x: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={phone ? { y: '100%' } : { x: 40, opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
            transition={spring.sheet}
            drag={phone ? 'y' : false}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose()
            }}
          >
            {phone && <div className="sheet-grabber" onPointerDown={(e) => drag.start(e)} />}
            <header className="sheet-head" onPointerDown={(e) => phone && drag.start(e)}>
              <div>
                <h2>{title}</h2>
                {subtitle && <p>{subtitle}</p>}
              </div>
              <button className="btn btn--glass btn--icon btn--sm" data-close onClick={onClose} aria-label="Close">
                <X />
              </button>
            </header>
            <div className="sheet-body">{children}</div>
            {footer && <footer className="sheet-foot">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
