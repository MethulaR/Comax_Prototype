import { animate, motion, useInView, useMotionValue, useTransform } from 'motion/react'
import QRCode from 'qrcode'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from '../lib/cx'
import { hueOf, initials } from '../lib/format'
import { rise } from './motion'

/* ---------- Brand ---------- */

export const MARK_PATH = 'M46.72 15.65 A22 22 0 1 0 46.72 48.35 L32 25.5 L17.28 48.35'

export function Monogram({ size = 28, tone = 'maroon', draw = false }: { size?: number; tone?: 'maroon' | 'silver'; draw?: boolean }) {
  const stops = tone === 'silver' ? ['#FDFDFD', '#C9CBD1', '#8C8F98', '#FDFDFD'] : ['#B8475C', '#8E1B30', '#6B1424', '#3D0A14']
  const id = `mg-${tone}-${size}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="8" y1="6" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset="0.45" stopColor={stops[1]} />
          <stop offset="0.75" stopColor={stops[2]} />
          <stop offset="1" stopColor={stops[3]} />
        </linearGradient>
      </defs>
      <motion.path
        d={MARK_PATH}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={draw ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }}
      />
    </svg>
  )
}

export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Monogram size={size} />
      <span>CoMax</span>
    </span>
  )
}

/* ---------- People ---------- */

export function Avatar({ person, name, size = 32 }: { person?: { firstName: string; lastName: string } | null; name?: string; size?: number }) {
  const label = name ?? (person ? `${person.firstName} ${person.lastName}` : '?')
  const text = name ? name.replace(/^Team /, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : initials(person)
  return (
    <span className="avatar" style={{ ['--s' as string]: `${size}px`, ['--h' as string]: hueOf(label) }} aria-hidden="true">
      {text}
    </span>
  )
}

/* ---------- Status ---------- */

export type Tone = 'neutral' | 'maroon' | 'green' | 'amber' | 'blue' | 'red'
export function Badge({ tone = 'neutral', dot, live, icon, children, className }: { tone?: Tone; dot?: boolean; live?: boolean; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cx('badge', tone !== 'neutral' && `badge--${tone}`, (dot || live) && 'badge--dot', live && 'badge--live', className)}>
      {icon}
      {children}
    </span>
  )
}

export function Callout({ tone, icon, children }: { tone?: 'amber' | 'maroon' | 'green' | 'red'; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className={cx('callout', tone && `callout--${tone}`)}>
      {icon}
      <div>{children}</div>
    </div>
  )
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="tile-icon">{icon}</span>
      <h4>{title}</h4>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ h = 16, w = '100%', r }: { h?: number; w?: number | string; r?: number }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} />
}

export function TileIcon({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span className="tile-icon" style={color ? { ['--c' as string]: color } : undefined}>
      {children}
    </span>
  )
}

/* ---------- Numbers ---------- */

/** Counts up to the value when it scrolls into view, then follows changes smoothly. */
export function CountUp({ value, decimals = 0, duration = 1.1 }: { value: number; decimals?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => v.toLocaleString('en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    if (!inView) return
    const c = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [inView, value, mv, duration])
  return <motion.span ref={ref} className="tabular">{text}</motion.span>
}

/** Animated progress bar. */
export function Bar({ value, max = 100, color }: { value: number; max?: number; color?: string }) {
  const p = max ? Math.max(0, Math.min(1, value / max)) : 0
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.i style={color ? { background: color } : undefined} initial={{ scaleX: 0 }} animate={{ scaleX: p }} transition={{ type: 'spring', stiffness: 120, damping: 22 }} />
    </div>
  )
}

/** Apple Watch style ring. */
export function Ring({ value, max = 100, size = 56, stroke = 6, children, color = 'url(#ring-grad)', track = 'var(--fill-2)' }: { value: number; max?: number; size?: number; stroke?: number; children?: ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = max ? Math.max(0, Math.min(1, value / max)) : 0
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#B8475C" />
            <stop offset="1" stopColor="#6B1424" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - p) }}
          transition={{ type: 'spring', stiffness: 60, damping: 18 }}
          style={{ rotate: -90, transformOrigin: '50% 50%' }}
        />
      </svg>
      {children && <div className="ring-label">{children}</div>}
    </div>
  )
}

/* ---------- QR digital ID ---------- */

export function QR({ value, size = 180 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a1a1e', light: '#00000000' } }).then(setSvg)
  }, [value])
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label="QR code for your digital ID" dangerouslySetInnerHTML={{ __html: svg }} />
}

/* ---------- Page scaffolding ---------- */

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.header className="page-head" variants={rise}>
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p className="page-lead">{children}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </motion.header>
  )
}

export function Section({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <motion.section className={className} variants={rise} {...(rest as object)}>
      {children}
    </motion.section>
  )
}
