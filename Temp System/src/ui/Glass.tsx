import { forwardRef, useEffect, useImperativeHandle, useRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../lib/cx'

type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  as?: ElementType
  tone?: 'default' | 'strong' | 'clear'
  /** Pointer following highlight. */
  specular?: boolean
  /** Bend what sits behind. Chromium only, costs GPU, use on small chrome only. */
  refract?: boolean
  children?: ReactNode
} & Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

/** Feeds the pointer position to --mx and --my so the specular highlight can follow it. */
export function useSpecular(ref: React.RefObject<HTMLElement | null>, on = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !on || matchMedia('(hover: none)').matches) return
    let raf = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    }
    el.addEventListener('pointermove', move)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', move)
    }
  }, [ref, on])
}

export const Glass = forwardRef<HTMLElement, Props>(function Glass({ as: Tag = 'div', tone = 'default', specular = true, refract, className, children, ...rest }, fwd) {
  const ref = useRef<HTMLElement>(null)
  useImperativeHandle(fwd, () => ref.current as HTMLElement)
  useSpecular(ref, specular)
  return (
    <Tag
      ref={ref}
      className={cx('glass', tone !== 'default' && `glass--${tone}`, className)}
      data-specular={specular || undefined}
      data-refract={refract || undefined}
      {...rest}
    >
      {children}
    </Tag>
  )
})

/** SVG displacement used by backdrop-filter on Chromium. */
export function RefractFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="cmx-refract" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="2" seed="11" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="2.4" result="soft" />
        <feDisplacementMap in="SourceGraphic" in2="soft" scale="34" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}

export function detectRefraction() {
  const ua = navigator.userAgent
  const chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox\//.test(ua)
  if (chromium && CSS.supports('backdrop-filter', 'url(#cmx-refract) blur(2px)')) document.documentElement.classList.add('has-refraction')
}

export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}
