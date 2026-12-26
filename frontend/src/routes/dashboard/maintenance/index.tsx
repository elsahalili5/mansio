import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PlayCircle, Plus } from 'lucide-react'
import { requireRole } from '#/lib/route-guard'
import { Button } from '#/components/Button'
import { ConfirmModal } from '#/components/ConfirmModal'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { MaintenanceAssignSelect } from '#/modules/maintenance/components/MaintenanceAssignSelect'
import { MaintenanceModal } from '#/modules/maintenance/components/MaintenanceModal'
import {
  useCreateMaintenanceRequest,
  useDeleteMaintenanceRequest,
  useMaintenanceRequests,
  useUpdateMaintenanceStatus,
} from '#/modules/maintenance/hooks/use-maintenance-requests'
import { MaintenancePriority, ROLES, TaskStatus } from '@mansio/shared'
import type { MaintenanceRequestResponse } from '@mansio/shared'

export const Route = createFileRoute('/dashboard/maintenance/')({
  beforeLoad: ({ context }) => {
    requireRole(context.auth, {
      role: [
        ROLES.ADMIN,
        ROLES.MANAGER,
        ROLES.RECEPTIONIST,
        ROLES.HOUSEKEEPING,
      ],
      redirectTo: '/dashboard',
    })
  },
  component: MaintenancePage,
})

const priorityStyles: Record<
  MaintenancePriority,
  { label: string; className: string }
> = {
  [MaintenancePriority.LOW]: {
    label: 'Low',
    className: 'bg-mansio-ink/10 text-mansio-mocha',
  },
  [MaintenancePriority.MEDIUM]: {
    label: 'Medium',
    className: 'bg-amber-50 text-amber-600',
  },
  [MaintenancePriority.HIGH]: {
    label: 'High',
    className: 'bg-red-50 text-red-600',
  },
}

const statusStyles: Record<TaskStatus, { label: string; className: string }> = {
  [TaskStatus.PENDING]: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-600',
  },
  [TaskStatus.IN_PROGRESS]: {
    label: 'In Progress',
    className: 'bg-blue-50 text-blue-600',
  },
  [TaskStatus.COMPLETED]: {
    label: 'Completed',
    className: 'bg-emerald-50 text-emerald-600',
  },
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`text-xs font-medium px-2 py-1 rounded-md ${className}`}>
      {label}
    </span>
  )
}

function MaintenancePage() {
  const [showAdd, setShowAdd] = useState(false)
  const [deleteTarget, setDeleteTarget] =
    useState<MaintenanceRequestResponse | null>(null)
  const { user, hasRole } = useAuth()
  const { data: requests, isLoading, isError } = useMaintenanceRequests()
  const createMutation = useCreateMaintenanceRequest()
  const updateStatus = useUpdateMaintenanceStatus()
  const deleteMutation = useDeleteMaintenanceRequest()

  const canManage = hasRole([ROLES.ADMIN, ROLES.MANAGER])

  const columns: Column<MaintenanceRequestResponse>[] = [
    {
      key: 'room',
      header: 'Room',
      render: (r) => (
        <span className="text-sm font-medium text-mansio-ink">
          Room {r.room.room_number}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Problem',
      render: (r) => (
        <div className="max-w-xs">
          <p className="text-sm text-mansio-ink truncate" title={r.title}>
            {r.title}
          </p>
          {r.description && (
            <p
              className="text-xs text-mansio-mocha truncate"
              title={r.description}
            >
              {r.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (r) => <Badge {...priorityStyles[r.priority]} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge {...statusStyles[r.status]} />,
    },
    {
      key: 'staff',
      header: 'Assigned To',
      render: (r) =>
        canManage && r.status !== TaskStatus.COMPLETED ? (
          <MaintenanceAssignSelect request={r} />
        ) : (
          <span className="text-sm text-mansio-mocha">
            {r.staff
              ? `${r.staff.user.first_name} ${r.staff.user.last_name}`
              : 'Unassigned'}
          </span>
        ),
    },
    {
      key: 'reported_by',
      header: 'Reported',
      render: (r) => (
        <div className="text-sm text-mansio-mocha">
          <p>
            {r.reported_by
              ? `${r.reported_by.first_name} ${r.reported_by.last_name}`
              : '—'}
          </p>
          <p className="text-xs">
            {new Date(r.created_at).toLocaleDateString()}
          </p>
        </div>
      ),
    },
    {
      key: 'action',
      header: '',
      render: (r) => {
        const canUpdate = canManage || r.staff?.user.id === user?.id
        if (!canUpdate || r.status === TaskStatus.COMPLETED) return null

        const next =
          r.status === TaskStatus.PENDING
            ? TaskStatus.IN_PROGRESS
            : TaskStatus.COMPLETED
        return (
          <Button
            variant="ghost"
            onClick={() =>
              updateStatus.mutate({ id: r.id, data: { status: next } })
            }
            disabled={updateStatus.isPending}
            startIcon={<PlayCircle size={13} />}
          >
            Mark {statusStyles[next].label}
          </Button>
        )
      },
    },
  ]

  return (
    <>
      {showAdd && (
        <MaintenanceModal
          onClose={() => setShowAdd(false)}
          onSubmit={(data) =>
            createMutation.mutate(data, { onSuccess: () => setShowAdd(false) })
          }
          isPending={createMutation.isPending}
          error={createMutation.error}
        />
      )}
      {deleteTarget && (
        <ConfirmModal
          message={`Delete "${deleteTarget.title}" for Room ${deleteTarget.room.room_number}?`}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() =>
            deleteMutation.mutate(deleteTarget.id, {
              onSuccess: () => setDeleteTarget(null),
            })
          }
          isLoading={deleteMutation.isPending}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-mansio-mocha">
          {requests ? `${requests.length} requests total` : ''}
        </p>
        <Button
          onClick={() => {
            createMutation.reset()
            setShowAdd(true)
          }}
          startIcon={<Plus size={13} />}
        >
          Report Problem
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          Loading...
        </p>
      )}
      {isError && (
        <p className="text-sm text-center py-10 text-red-500">
          Failed to load maintenance requests.
        </p>
      )}
      {requests && (
        <DataTable
          title="Maintenance Requests"
          columns={columns}
          rows={requests}
          getRowKey={(r) => String(r.id)}
          onDelete={canManage ? setDeleteTarget : undefined}
        />
      )}
    </>
  )
}
