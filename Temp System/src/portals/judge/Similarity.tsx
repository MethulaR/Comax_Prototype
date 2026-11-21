import { Navigate } from 'react-router-dom'
import type { Judge } from '../../domain/types'
import { PageHeader } from '../../ui/bits'
import { SimilarityFlags } from '../shared/SimilarityFlags'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function Similarity() {
  const { d, me } = usePortal()
  if (!(me as Judge).isChief) return <Navigate to="/j" replace />
  if (!d) return <PageSkeleton />
  return (
    <>
      <PageHeader eyebrow="Coding round" title="Similarity flags">
        Submissions that look alike across teams. Review each pair and clear it or confirm it for the organizers.
      </PageHeader>
      <SimilarityFlags d={d} />
    </>
  )
}
