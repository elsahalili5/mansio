import { createLazyFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { Button } from '#/components/Button'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import { ROLES } from '@mansio/shared'
import {
  useCreateGuest,
  useCreateStaff,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from '#/modules/users/hooks/use-users'
import { UserModal } from '#/modules/users/components/UserModal'
import { CreateGuestModal } from '#/modules/guest/components/CreateGuestModal'
import { CreateStaffModal } from '#/modules/staff/components/CreateStaffModal'
import { ConfirmModal } from '#/components/ConfirmModal'
import type { UserEditPayload } from '#/modules/users/components/UserModal'
import type { UserResponse } from '@mansio/shared'

export const Route = createLazyFileRoute('/dashboard/users/')({
  component: UsersPage,
})

const cell = (value: string | null | undefined) => (
  <span className="text-sm text-mansio-mocha">{value ?? '—'}</span>
)

function UsersPage() {
  const [showAddGuest, setShowAddGuest] = useState(false)
  const [showAddStaff, setShowAddStaff] = useState(false)
  const [editTarget, setEditTarget] = useState<UserResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UserResponse | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const { data: users, isLoading, isError } = useUsers()
  const { hasRole } = useAuth()

  const filteredUsers = searchQuery && users
    ? users.filter((u) => {
        const q = searchQuery.toLowerCase()
        const name = `${u.first_name} ${u.last_name}`.toLowerCase()
        const email = u.email.toLowerCase()
        const role = (u.user_roles[0]?.role?.name ?? '').toLowerCase()
        return name.includes(q) || email.includes(q) || role.includes(q)
      })
    : users
  const canCreate = hasRole([ROLES.ADMIN, ROLES.MANAGER])
  const createGuestMutation = useCreateGuest()
  const createStaffMutation = useCreateStaff()
  const updateMutation = useUpdateUser()
  const deleteMutation = useDeleteUser()

  const columns: Column<UserResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (r) => (
        <span className="text-sm font-medium text-mansio-ink">
          {r.first_name} {r.last_name}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (r) => cell(r.email),
    },
    {
      key: 'role',
      header: 'Role',
      render: (r) => {
        const role = r.user_roles[0]?.role?.name ?? '—'
        return (
          <span className="text-sm text-mansio-mocha capitalize">
            {role.toLowerCase()}
          </span>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className="text-sm text-mansio-mocha capitalize">
          {r.status.toLowerCase()}
        </span>
      ),
    },
  ]

  async function handleEdit(data: UserEditPayload) {
    if (!editTarget) return
    await updateMutation.mutateAsync({ id: editTarget.id, data })
    setEditTarget(null)
  }

  return (
    <>
      {showAddGuest && (
        <CreateGuestModal
          onClose={() => setShowAddGuest(false)}
          onSubmit={async (data) => {
            await createGuestMutation.mutateAsync(data)
            setShowAddGuest(false)
          }}
          isPending={createGuestMutation.isPending}
          error={createGuestMutation.error}
        />
      )}
      {showAddStaff && (
        <CreateStaffModal
          onClose={() => setShowAddStaff(false)}
          onSubmit={async (data) => {
            await createStaffMutation.mutateAsync(data)
            setShowAddStaff(false)
          }}
          isPending={createStaffMutation.isPending}
          error={createStaffMutation.error}
        />
      )}
      {deleteTarget && (
        <ConfirmModal
          message={`Are you sure you want to delete user ${deleteTarget.first_name} ${deleteTarget.last_name}?`}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onClose={() => { deleteMutation.reset(); setDeleteTarget(null) }}
          isLoading={deleteMutation.isPending}
          error={
            deleteMutation.isError
              ? ((deleteMutation.error as any)?.response?.data?.error ?? 'Failed to delete user.')
              : null
          }
        />
      )}
      {editTarget && (
        <UserModal
          defaultValues={editTarget}
          onClose={() => setEditTarget(null)}
          onEdit={handleEdit}
          isPending={updateMutation.isPending}
          error={updateMutation.error}
        />
      )}

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-mansio-mocha">
          {users ? `${users.length} users total` : ''}
        </p>
        {canCreate && (
          <div className="flex gap-3">
            <Button
              onClick={() => { createGuestMutation.reset(); setShowAddGuest(true) }}
              startIcon={<Plus size={13} />}
            >
              Add Guest
            </Button>
            <Button
              onClick={() => { createStaffMutation.reset(); setShowAddStaff(true) }}
              startIcon={<Plus size={13} />}
            >
              Add Staff
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setSearchQuery(searchInput)}
          placeholder="Search by name, email or role..."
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
          Failed to load users.
        </p>
      )}
      {users && (
        <DataTable
          title="All Users"
          columns={columns}
          rows={filteredUsers ?? []}
          getRowKey={(r) => String(r.id)}
          onEdit={(r) => setEditTarget(r)}
          onDelete={(r) => setDeleteTarget(r)}
        />
      )}
    </>
  )
}
