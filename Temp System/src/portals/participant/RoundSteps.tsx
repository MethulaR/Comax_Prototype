import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { cx } from '../../lib/cx'
import type { roundProgress } from './myTeam'

type Progress = ReturnType<typeof roundProgress>

/** Three step tracker: submitted, judged, released. The line fills as the team moves on. */
export function RoundSteps({ progress }: { progress: Progress }) {
  const { steps, current } = progress
  const fill = Math.max(0, Math.min(steps.length - 1, current)) / (steps.length - 1)
  return (
    <div className="round-steps">
      <div className="round-steps-track" aria-hidden="true">
        <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: current >= steps.length ? 1 : fill }} transition={{ type: 'spring', stiffness: 90, damping: 20, delay: 0.2 }} />
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.label} className={cx(s.done && 'is-done', i === current && 'is-current')}>
            <span className="round-step-dot">{s.done && <Check size={11} strokeWidth={3} />}</span>
            <span>{s.label}</span>
          </li>
        ))}
      </ol>
      <p className="round-steps-note">{progress.note}</p>
    </div>
  )
}

/** Compact version for lists: three dots. */
export function RoundDots({ progress }: { progress: Progress }) {
  return (
    <span className="round-dots" aria-label={progress.note}>
      {progress.steps.map((s, i) => (
        <i key={s.label} className={cx(s.done && 'is-done', i === progress.current && 'is-current')} />
      ))}
    </span>
  )
}
