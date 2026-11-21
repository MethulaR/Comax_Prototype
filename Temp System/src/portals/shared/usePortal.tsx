import { motion } from 'motion/react'
import { useAuth } from '../../auth/AuthProvider'
import { useCompetition } from '../../auth/CompetitionProvider'
import { Skeleton } from '../../ui/bits'
import { rise } from '../../ui/motion'

/** The signed in person plus everything derived about the current competition. */
export function usePortal() {
  const { session } = useAuth()
  const { d, error } = useCompetition()
  return { d, session: session!, me: session!.person, error }
}

export function PageSkeleton() {
  return (
    <motion.div variants={rise} className="grid" style={{ marginTop: 24 }}>
      <Skeleton h={14} w={120} />
      <Skeleton h={40} w={360} r={14} />
      <div className="grid stats-grid" style={{ marginTop: 12 }}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} h={118} r={26} />
        ))}
      </div>
      <Skeleton h={320} r={28} />
    </motion.div>
  )
}
