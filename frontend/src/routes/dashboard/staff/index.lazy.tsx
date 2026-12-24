import { createLazyFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { ROLES } from '@mansio/shared'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { Button } from '#/components/Button'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import {
  useStaff,
  useCreateStaff,
  useUpdateStaff,
  useDeleteStaff,
} from '#/modules/staff/hooks/use-staff'
import { CreateStaffModal } from '#/modules/staff/components/CreateStaffModal'
import { EditStaffModal } from '#/modules/staff/components/EditStaffModal'
import { ConfirmModal } from '#/components/ConfirmModal'
import { useUpdateUser } from '#/modules/users/hooks/use-users'
import type { EditStaffInput } from '#/modules/staff/hooks/use-staff-form'
import type { StaffResponse } from '@mansio/shared'

export const Route = createLazyFileRoute('/dashboard/staff/')({
  component: StaffPage,
})

const cell = (value: string | null | undefined) => (
  <span className="text-sm text-mansio-mocha">{value ?? '—'}</span>
)

function StaffPage() {
  const { hasRole } = useAuth()
  const canCreate = hasRole([ROLES.ADMIN, ROLES.MANAGER])
  const [showAdd, setShowAdd] = useState(false)
  const [editTarget, setEditTarget] = useState<StaffResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StaffResponse | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const { data: staff, isLoading, isError } = useStaff()

  const filteredStaff = searchQuery && staff
    ? staff.filter((s) => {
        const q = searchQuery.toLowerCase()
        const name = `${s.user.first_name} ${s.user.last_name}`.toLowerCase()
        const email = s.user.email.toLowerCase()
        const phone = (s.phone_number ?? '').toLowerCase()
        const shift = s.shift.toLowerCase()
        return name.includes(q) || email.includes(q) || phone.includes(q) || shift.includes(q)
      })
    : staff
  const createMutation = useCreateStaff()
  const updateMutation = useUpdateStaff()
  const updateUserMutation = useUpdateUser()
  const deleteMutation = useDeleteStaff()

  const columns: Column<StaffResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (r) => (
        <span className="text-sm font-medium text-mansio-ink">
          {r.user.first_name} {r.user.last_name}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (r) => cell(r.user.email),
    },
    {
      key: 'phone_number',
      header: 'Phone',
      render: (r) => cell(r.phone_number),
    },
    {
      key: 'shift',
      header: 'Shift',
      render: (r) => (
        <span className="text-sm text-mansio-mocha capitalize">
          {r.shift.toLowerCase()}
        </span>
      ),
    },
  ]

  return (
    <>
      {showAdd && (
        <CreateStaffModal
          onClose={() => setShowAdd(false)}
          onSubmit={async (data) => {
            await createMutation.mutateAsync(data)
            setShowAdd(false)
          }}
          isPending={createMutation.isPending}
          error={createMutation.error}
        />
      )}
      {deleteTarget && (
        <ConfirmModal
          message={`Are you sure you want to delete staff ${deleteTarget.user.first_name} ${deleteTarget.user.last_name}?`}
          onConfirm={() => deleteMutation.mutate(deleteTarget.user_id)}
          onClose={() => { deleteMutation.reset(); setDeleteTarget(null) }}
          isLoading={deleteMutation.isPending}
        />
      )}
      {editTarget && (
        <EditStaffModal
          defaultValues={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={async (data: EditStaffInput) => {
            const clean = <T extends object>(obj: T) =>
              Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null)) as T
            const { first_name, last_name, email, password, status, role, ...staffFields } = data
            await Promise.all([
              updateMutation.mutateAsync({ id: editTarget.id, data: clean(staffFields) as any }),
              updateUserMutation.mutateAsync({ id: editTarget.user_id, data: clean({ first_name, last_name, email, password, status, role }) as any }),
            ])
            setEditTarget(null)
          }}
          isPending={updateMutation.isPending || updateUserMutation.isPending}
          error={updateMutation.error ?? updateUserMutation.error}
        />
      )}

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-mansio-mocha">
          {staff ? `${staff.length} staff total` : ''}
        </p>
        {canCreate && (
          <Button
            onClick={() => { createMutation.reset(); setShowAdd(true) }}
            startIcon={<Plus size={13} />}
          >
            Add Staff
          </Button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setSearchQuery(searchInput)}
          placeholder="Search by name, email, phone or shift..."
          className="flex-1 px-4 py-2 text-sm border border-mansio-ink/20 rounded-lg bg-white text-mansio-ink placeholder:text-mansio-mocha/50 focus:outline-none focus:border-mansio-ink/40"
        />
        <Button
          startIcon={<Search size={14} />}
          onClick={() => setSearchQuery(searchInput)}
        >
          Search
        </Button>
        {searchQuery && (
          <Button variant="outline" onClick={() => { setSearchQuery(''); setSearchInput('') }}>
            Clear
          </Button>
        )}
      </div>

      {isLoading && (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          Loading...
        </p>
      )}
      {isError && (
        <p className="text-sm text-center py-10 text-red-500">
          Failed to load staff.
        </p>
      )}
      {staff && (
        <DataTable
          title="All Staff"
          columns={columns}
          rows={filteredStaff ?? []}
          getRowKey={(r) => String(r.id)}
          onEdit={(r) => { updateMutation.reset(); setEditTarget(r) }}
          onDelete={(r) => setDeleteTarget(r)}
        />
      )}
    </>
  )
}
