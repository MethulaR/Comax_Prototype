import { PageHeader } from '../../ui/bits'
import { AttendanceBoard } from '../shared/AttendanceBoard'
import { PageSkeleton, usePortal } from '../shared/usePortal'

export function Attendance() {
  const { d } = usePortal()
  if (!d) return <PageSkeleton />
  return (
    <>
      <PageHeader eyebrow="QR attendance" title="Attendance">
        Scan each participant’s digital ID at every session and round day. Late arrivals are marked automatically after 30 minutes.
      </PageHeader>
      <AttendanceBoard d={d} />
    </>
  )
}
