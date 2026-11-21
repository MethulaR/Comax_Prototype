import type { Coordinator } from '../../domain/types'
import { PageHeader } from '../../ui/bits'
import { AttendanceBoard } from '../shared/AttendanceBoard'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function CheckIn() {
  const { d, me } = usePortal()
  if (!d) return <PageSkeleton />
  return (
    <>
      <PageHeader eyebrow={d.inst((me as Coordinator).institutionId)?.name} title="Check in">
        Scan your students’ digital IDs as they arrive. You only see participants from your institution.
      </PageHeader>
      <AttendanceBoard d={d} institutionId={(me as Coordinator).institutionId} />
    </>
  )
}
