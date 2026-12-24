import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '#/lib/route-guard'
import { ROLES } from '@mansio/shared'
import { useState } from 'react'
import { List, CheckCircle, XCircle, Plus } from 'lucide-react'
import { Button } from '#/components/Button'
import { DataTable } from '#/modules/admin/components/DataTable'
import { ConfirmModal } from '#/components/ConfirmModal'
import { CreateServiceOrderModal } from '#/modules/service-orders/components/CreateServiceOrderModal'
import type { Column } from '#/modules/admin/components/DataTable'
import type { ServiceOrderResponse, ServiceOrderStatus } from '@mansio/shared'
import {
  useServiceOrders,
  useCreateServiceOrder,
  useCancelServiceOrder,
  useMarkDelivered,
} from '#/modules/service-orders/hooks/use-service-orders'
import { useExtraServices } from '#/modules/extra-services/extra-service/hooks/use-extra-services'
import { useReservations } from '#/modules/reservation/hooks/use-reservations'

export const Route = createFileRoute('/dashboard/service-orders/')({
  beforeLoad: ({ context }) => {
    requireRole(context.auth, {
      role: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
      redirectTo: '/dashboard',
    })
  },
  component: ServiceOrdersPage,
})

type StatusFilter = 'ALL' | ServiceOrderStatus

const statusColors: Record<ServiceOrderStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-mansio-ink/10 text-mansio-mocha',
}

const fmt = (d: string) =>
  new Date(d).toLocaleString('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  })

function ServiceOrdersPage() {
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [cancelTarget, setCancelTarget] = useState<ServiceOrderResponse | null>(
    null,
  )
  const [deliverTarget, setDeliverTarget] =
    useState<ServiceOrderResponse | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  const { data: orders, isLoading, isError } = useServiceOrders()
  const { data: services = [] } = useExtraServices()
  const { data: reservations = [] } = useReservations()
  const cancelMutation = useCancelServiceOrder()
  const deliverMutation = useMarkDelivered()
  const createMutation = useCreateServiceOrder()

  const filtered = orders
    ? filter === 'ALL'
      ? orders
      : orders.filter((o) => o.status === filter)
    : []

  const columns: Column<ServiceOrderResponse>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (r) => <span className="text-sm text-mansio-mocha">#{r.id}</span>,
    },
    {
      key: 'service',
      header: 'Service',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-mansio-ink">
            {r.service.name}
          </p>
          <p className="text-xs text-mansio-mocha">{r.service.category.name}</p>
        </div>
      ),
    },
    {
      key: 'reservation',
      header: 'Reservation',
      render: (r) => (
        <span className="text-sm text-mansio-mocha">#{r.reservation_id}</span>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (r) => (
        <span className="text-sm text-mansio-mocha">{r.quantity}</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      render: (r) => {
        const total = r.invoice_item
          ? Number(r.invoice_item.total).toFixed(2)
          : (r.quantity * Number(r.unit_price)).toFixed(2)
        return (
          <span className="text-sm font-medium text-mansio-ink">€{total}</span>
        )
      },
    },
    {
      key: 'ordered_by',
      header: 'Ordered By',
      render: (r) => (
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-mansio-ink/5 text-mansio-mocha">
          {r.ordered_by_guest ? 'Guest' : 'Staff'}
        </span>
      ),
    },
    {
      key: 'ordered_at',
      header: 'Ordered At',
      render: (r) => (
        <span className="text-sm text-mansio-mocha">{fmt(r.ordered_at)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${statusColors[r.status]}`}
        >
          {r.status.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex gap-2 justify-end whitespace-nowrap">
          {(r.status === 'IN_PROGRESS' || r.status === 'PENDING') && (
            <>
              {r.status === 'IN_PROGRESS' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeliverTarget(r)
                  }}
                  className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 transition-colors"
                >
                  <CheckCircle size={13} />
                  Deliver
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setCancelTarget(r)
                }}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-600 transition-colors"
              >
                <XCircle size={13} />
                Cancel
              </button>
            </>
          )}
        </div>
      ),
    },
  ]

  const filterButtons: { label: string; value: StatusFilter }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Delivered', value: 'DELIVERED' },
    { label: 'Cancelled', value: 'CANCELLED' },
  ]

  return (
    <>
      {showCreate && (
        <CreateServiceOrderModal
          onClose={() => { createMutation.reset(); setShowCreate(false) }}
          onSubmit={async (data) => {
            await createMutation.mutateAsync(data)
            setShowCreate(false)
          }}
          services={services}
          reservations={reservations}
          isPending={createMutation.isPending}
          error={createMutation.error}
        />
      )}

      {cancelTarget && (
        <ConfirmModal
          message={`Cancel service order #${cancelTarget.id} — "${cancelTarget.service.name}"?`}
          onClose={() => setCancelTarget(null)}
          onConfirm={() => {
            cancelMutation.mutate({ id: cancelTarget.id, data: {} })
            setCancelTarget(null)
          }}
        />
      )}

      {deliverTarget && (
        <ConfirmModal
          message={`Mark service order #${deliverTarget.id} — "${deliverTarget.service.name}" as delivered?`}
          onClose={() => setDeliverTarget(null)}
          onConfirm={() => {
            deliverMutation.mutate(deliverTarget.id)
            setDeliverTarget(null)
          }}
        />
      )}

      <div className="flex gap-2 mb-6 flex-wrap justify-between">
        <div className="flex gap-2 flex-wrap">
          {filterButtons.map(({ label, value }) => (
            <Button
              key={value}
              variant={filter === value ? 'primary' : 'outline'}
              startIcon={value === 'ALL' ? <List size={14} /> : undefined}
              onClick={() => setFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <Button
          startIcon={<Plus size={14} />}
          onClick={() => setShowCreate(true)}
        >
          New Order
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          Loading...
        </p>
      )}
      {isError && (
        <p className="text-sm text-center py-10 text-red-500">
          Failed to load service orders.
        </p>
      )}
      {!isLoading && !isError && (
        <DataTable
          title={`Service Orders${filter !== 'ALL' ? ` — ${filter.replace('_', ' ')}` : ''}`}
          columns={columns}
          rows={filtered}
          getRowKey={(r) => String(r.id)}
        />
      )}
    </>
  )
}
