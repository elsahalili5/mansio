import { createLazyFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { CalendarCheck, LogOut, List, Search, TriangleAlert } from 'lucide-react'
import { DataTable } from '#/modules/admin/components/DataTable'
import { Button } from '#/components/Button'
import type { Column } from '#/modules/admin/components/DataTable'
import type { ReservationResponse } from '@mansio/shared'
import {
  useReservations,
  useTodaysCheckIns,
  useTodaysCheckOuts,
} from '#/modules/reservation/hooks/use-reservations'
import { RiskBadge } from '#/modules/analytics/components/RiskBadge'
import { useCancellationRisks } from '#/modules/analytics/hooks/use-cancellation-risks'
import { ReservationModal } from '#/modules/reservation/components/ReservationModal'

export const Route = createLazyFileRoute('/dashboard/reservations/')({
  component: ReservationsPage,
})

type Tab = 'arrivals' | 'departures' | 'all' | 'high-risk'

const statusColors: Record<string, string> = {
  CONFIRMED:   'bg-blue-100 text-blue-700',
  CHECKED_IN:  'bg-green-100 text-green-700',
  CHECKED_OUT: 'bg-mansio-ink/10 text-mansio-mocha',
  CANCELLED:   'bg-red-100 text-red-500',
  NO_SHOW:     'bg-amber-100 text-amber-700',
}

const fmt = (d: string | Date) => new Date(d).toLocaleDateString('en-GB')

function ReservationsPage() {
  const [tab, setTab] = useState<Tab>('arrivals')
  const [selected, setSelected] = useState<ReservationResponse | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: allReservations,       isLoading: loadingAll }        = useReservations()
  const { data: arrivalReservations,   isLoading: loadingArrivals }   = useTodaysCheckIns()
  const { data: departureReservations, isLoading: loadingDepartures } = useTodaysCheckOuts()
  const { data: risks } = useCancellationRisks()

  // Predictions are only for upcoming stays, and can be older than the reservation status.
  const getRisk = (r: ReservationResponse) =>
    r.status === 'CONFIRMED' ? risks?.get(r.id) : undefined

  const highRiskReservations = (allReservations ?? [])
    .filter((r) => getRisk(r)?.risk === 'high')
    .sort((a, b) => new Date(a.check_in_date).getTime() - new Date(b.check_in_date).getTime())

  const baseRows =
    tab === 'arrivals'   ? (arrivalReservations   ?? []) :
    tab === 'departures' ? (departureReservations ?? []) :
    tab === 'high-risk'  ? highRiskReservations :
                           (allReservations        ?? [])

  const rows = searchQuery
    ? baseRows.filter((r) => {
        const full = `${r.guest.user.first_name} ${r.guest.user.last_name}`.toLowerCase()
        return full.includes(searchQuery.toLowerCase())
      })
    : baseRows

  const isLoading =
    tab === 'arrivals'   ? loadingArrivals :
    tab === 'departures' ? loadingDepartures :
                           loadingAll

  const tableTitle =
    tab === 'arrivals'   ? "Today's Arrivals" :
    tab === 'departures' ? "Today's Departures" :
    tab === 'high-risk'  ? 'High Cancellation Risk' :
                           'All Reservations'

  const columns: Column<ReservationResponse>[] = [
    {
      key: 'guest',
      header: 'Guest',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-mansio-ink">
            {r.guest.user.first_name} {r.guest.user.last_name}
          </p>
          <p className="text-xs text-mansio-mocha">{r.guest.user.email}</p>
        </div>
      ),
    },
    {
      key: 'room',
      header: 'Room',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-mansio-ink">#{r.room.room_number}</p>
          <p className="text-xs text-mansio-mocha">{r.room.room_type.name}</p>
        </div>
      ),
    },
    {
      key: 'check_in_date',
      header: 'Check In',
      render: (r) => <span className="text-sm text-mansio-mocha">{fmt(r.check_in_date)}</span>,
    },
    {
      key: 'check_out_date',
      header: 'Check Out',
      render: (r) => <span className="text-sm text-mansio-mocha">{fmt(r.check_out_date)}</span>,
    },
    {
      key: 'guests',
      header: 'Guests',
      render: (r) => (
        <span className="text-sm text-mansio-mocha">
          {r.adults}A{r.children > 0 ? ` / ${r.children}C` : ''}
        </span>
      ),
    },
    {
      key: 'invoice',
      header: 'Total',
      render: (r) => {
        if (!r.invoice) return <span className="text-xs text-mansio-mocha">—</span>
        return <span className="text-sm font-medium text-mansio-ink">€{Number(r.invoice.total).toFixed(2)}</span>
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[r.status] ?? 'bg-mansio-ink/10 text-mansio-mocha'}`}>
          {r.status.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'risk',
      header: 'Cancel Risk',
      render: (r) => {
        const risk = getRisk(r)
        if (!risk) return <span className="text-xs text-mansio-mocha">—</span>
        return <RiskBadge risk={risk.risk} probability={risk.cancel_probability} />
      },
    },
  ]

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-6">
        <Button
          variant={tab === 'arrivals' ? 'primary' : 'outline'}
          startIcon={<CalendarCheck size={14} />}
          onClick={() => setTab('arrivals')}
        >
          Today's Arrivals
        </Button>
        <Button
          variant={tab === 'departures' ? 'primary' : 'outline'}
          startIcon={<LogOut size={14} />}
          onClick={() => setTab('departures')}
        >
          Today's Departures
        </Button>
        <Button
          variant={tab === 'all' ? 'primary' : 'outline'}
          startIcon={<List size={14} />}
          onClick={() => setTab('all')}
        >
          All Reservations
        </Button>
        <Button
          variant={tab === 'high-risk' ? 'primary' : 'outline'}
          startIcon={<TriangleAlert size={14} />}
          onClick={() => setTab('high-risk')}
        >
          High Risk
        </Button>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setSearchQuery(searchInput)}
          placeholder="Search by guest name..."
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
        <p className="text-sm text-center py-10 text-mansio-mocha">Loading...</p>
      )}

      {!isLoading && (
        <DataTable
          title={tableTitle}
          columns={columns}
          rows={rows}
          getRowKey={(r) => String(r.id)}
          onRowClick={(r) => setSelected(r)}
        />
      )}

      {selected && (
        <ReservationModal
          reservation={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}
