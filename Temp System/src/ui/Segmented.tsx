import { LayoutGroup, motion } from 'motion/react'
import { useId, type ReactNode } from 'react'
import { cx } from '../lib/cx'
import { spring } from './motion'

export interface SegOption<T extends string> {
  value: T
  label: ReactNode
  count?: number
}

/** iOS style segmented control. The thumb slides between options on a spring. */
export function Segmented<T extends string>({ options, value, onChange, className, label }: { options: SegOption<T>[]; value: T; onChange: (v: T) => void; className?: string; label?: string }) {
  const id = useId()
  return (
    <LayoutGroup id={id}>
      <div className={cx('seg', className)} role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.value === value && <motion.i layoutId="thumb" className="seg-thumb" transition={spring.pill} />}
            <span>
              {o.label}
              {o.count != null && <em className="count" style={{ fontStyle: 'normal' }}>{o.count}</em>}
            </span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <motion.span layout transition={spring.pill} style={{ left: checked ? 20 : 2 }} />
    </button>
  )
}
