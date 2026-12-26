import { Select } from '#/components/Select'
import { useStaff } from '#/modules/staff/hooks/use-staff'
import { useAssignMaintenanceRequest } from '../hooks/use-maintenance-requests'
import type { MaintenanceRequestResponse } from '@mansio/shared'

interface MaintenanceAssignSelectProps {
  request: MaintenanceRequestResponse
}

export function MaintenanceAssignSelect({
  request,
}: MaintenanceAssignSelectProps) {
  const { data: staff } = useStaff()
  const assignMutation = useAssignMaintenanceRequest()

  return (
    <Select
      aria-label={`Assign ${request.title}`}
      value={staff ? (request.staff?.id ?? '') : ''}
      disabled={!staff || assignMutation.isPending}
      onChange={(e) =>
        assignMutation.mutate({
          id: request.id,
          data: { staff_id: e.target.value ? Number(e.target.value) : null },
        })
      }
    >
      <option value="">Unassigned</option>
      {staff?.map((s) => (
        <option key={s.id} value={s.id}>
          {s.user.first_name} {s.user.last_name}
        </option>
      ))}
    </Select>
  )
}
