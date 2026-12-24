import { createLazyFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { ROLES } from '@mansio/shared'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { Button } from '#/components/Button'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import {
  useGuests,
  useCreateGuest,
  useUpdateGuest,
  useDeleteGuest,
} from '#/modules/guest/hooks/use-guests'
import { CreateGuestModal } from '#/modules/guest/components/CreateGuestModal'
import { EditGuestModal } from '#/modules/guest/components/EditGuestModal'
import { ConfirmModal } from '#/components/ConfirmModal'
import type { GuestResponse, UpdateGuestInput } from '@mansio/shared'

export const Route = createLazyFileRoute('/dashboard/guests/')({
  component: GuestsPage,
})

const cell = (value: string | null | undefined) => (
  <span className="text-sm text-mansio-mocha">{value ?? '—'}</span>
)

function GuestsPage() {
  const { hasRole } = useAuth()
  const canModify = hasRole([ROLES.ADMIN, ROLES.MANAGER])
  const [showAdd, setShowAdd] = useState(false)
  const [editTarget, setEditTarget] = useState<GuestResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GuestResponse | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const { data: guests, isLoading, isError } = useGuests()

  const filteredGuests = searchQuery && guests
    ? guests.filter((g) => {
        const q = searchQuery.toLowerCase()
        const name = `${g.user.first_name} ${g.user.last_name}`.toLowerCase()
        const email = g.user.email.toLowerCase()
        const phone = (g.phone_number ?? '').toLowerCase()
        const city = (g.city ?? '').toLowerCase()
        const country = (g.country ?? '').toLowerCase()
        return name.includes(q) || email.includes(q) || phone.includes(q) || city.includes(q) || country.includes(q)
      })
    : guests
  const createMutation = useCreateGuest()
  const updateMutation = useUpdateGuest()
  const deleteMutation = useDeleteGuest()

  const columns: Column<GuestResponse>[] = [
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
      key: 'city',
      header: 'City',
      render: (r) => cell(r.city),
    },
    {
      key: 'country',
      header: 'Country',
      render: (r) => cell(r.country),
    },
    {
      key: 'address',
      header: 'Address',
      render: (r) => cell(r.address),
    },
    {
      key: 'passport_number',
      header: 'Passport',
      render: (r) => cell(r.passport_number),
    },
    {
      key: 'date_of_birth',
      header: 'Date of Birth',
      render: (r) =>
        r.date_of_birth
          ? cell(new Date(r.date_of_birth).toLocaleDateString())
          : cell(null),
    },
  ]

  return (
    <>
      {showAdd && (
        <CreateGuestModal
          onClose={() => setShowAdd(false)}
          onSubmit={async (data) => {
            await createMutation.mutateAsync(data)
            setShowAdd(false)
          }}
          isPending={createMutation.isPending}
          error={createMutation.error}
        />
      )}
      {editTarget && (
        <EditGuestModal
          defaultValues={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={async (data: UpdateGuestInput) => {
            await updateMutation.mutateAsync({ id: editTarget.id, data })
            setEditTarget(null)
          }}
          isPending={updateMutation.isPending}
          error={updateMutation.error}
        />
      )}
      {deleteTarget && (
        <ConfirmModal
          message={`Are you sure you want to delete guest ${deleteTarget.user.first_name} ${deleteTarget.user.last_name}?`}
          onConfirm={async () => {
            await deleteMutation.mutateAsync(deleteTarget.user_id)
            setDeleteTarget(null)
          }}
          onClose={() => { deleteMutation.reset(); setDeleteTarget(null) }}
          isLoading={deleteMutation.isPending}
        />
      )}

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-mansio-mocha">
          {guests ? `${guests.length} guests total` : ''}
        </p>
        {canModify && (
          <Button onClick={() => { createMutation.reset(); setShowAdd(true) }} startIcon={<Plus size={13} />}>
            Add Guest
          </Button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setSearchQuery(searchInput)}
          placeholder="Search by name, email, phone, city or country..."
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
          Failed to load guests.
        </p>
      )}
      {guests && (
        <DataTable
          title="All Guests"
          columns={columns}
          rows={filteredGuests ?? []}
          getRowKey={(r) => String(r.id)}
          onEdit={canModify ? (r) => { updateMutation.reset(); setEditTarget(r) } : undefined}
          onDelete={canModify ? (r) => { deleteMutation.reset(); setDeleteTarget(r) } : undefined}
        />
      )}
    </>
  )
}
