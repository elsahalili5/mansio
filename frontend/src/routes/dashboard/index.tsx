import { createFileRoute, Navigate } from '@tanstack/react-router'
import { BedDouble, CalendarCheck, LogOut, Users } from 'lucide-react'
import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import { LiveEventsCard } from '#/modules/events/components/LiveEventsCard'
import { StatCard } from '#/modules/admin/components/StatCard'
import {
  useReservations,
  useTodaysCheckIns,
  useTodaysCheckOuts,
} from '#/modules/reservation/hooks/use-reservations'
import { useRooms } from '#/modules/rooms/room/hooks/use-rooms'
import type { ReservationResponse } from '@mansio/shared'
import { ROLES } from '@mansio/shared'
import { useAuth } from '#/modules/auth/hooks/use-auth'

export const Route = createFileRoute('/dashboard/')({
  component: RouteComponent,
})

const statusColors: Record<string, string> = {
  CONFIRMED: 'bg-blue-100 text-blue-700',
  CHECKED_IN: 'bg-green-100 text-green-700',
  CHECKED_OUT: 'bg-mansio-ink/10 text-mansio-mocha',
  CANCELLED: 'bg-red-100 text-red-500',
  NO_SHOW: 'bg-amber-100 text-amber-700',
}

const fmt = (d: string | Date) => new Date(d).toLocaleDateString('en-GB')

const recentColumns: Column<ReservationResponse>[] = [
  {
    key: 'guest',
    header: 'Guest',
    render: (r) => (
      <span className="text-sm text-mansio-ink">
        {r.guest.user.first_name} {r.guest.user.last_name}
      </span>
    ),
  },
  {
    key: 'room',
    header: 'Room',
    render: (r) => (
      <span className="text-xs text-mansio-mocha">#{r.room.room_number}</span>
    ),
  },
  {
    key: 'dates',
    header: 'Dates',
    render: (r) => (
      <span className="text-xs text-mansio-mocha">
        {fmt(r.check_in_date)} – {fmt(r.check_out_date)}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <span
        className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${statusColors[r.status] ?? 'bg-mansio-ink/10 text-mansio-mocha'}`}
      >
        {r.status.replace('_', ' ')}
      </span>
    ),
  },
]

function RouteComponent() {
  const { hasRole } = useAuth()
  const { data: reservations } = useReservations()
  const { data: arrivals } = useTodaysCheckIns()
  const { data: departures } = useTodaysCheckOuts()
  const { data: rooms } = useRooms()

  if (hasRole(ROLES.HOUSEKEEPING)) return <Navigate to="/dashboard/my-tasks" />

  const totalRooms = rooms?.length ?? 0
  const occupiedRooms =
    rooms?.filter((r) => r.status === 'OCCUPIED').length ?? 0
  const activeGuests =
    reservations?.filter((r) => r.status === 'CHECKED_IN').length ?? 0
  const recentBookings = (reservations ?? []).slice(0, 6)

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <StatCard
          label="Total Rooms"
          value={totalRooms}
          icon={BedDouble}
          change={`${occupiedRooms} occupied`}
        />
        <StatCard
          label="Today's Arrivals"
          value={arrivals?.length ?? 0}
          icon={CalendarCheck}
          change="expected today"
        />
        <StatCard
          label="Today's Departures"
          value={departures?.length ?? 0}
          icon={LogOut}
          change="checking out today"
        />
        <StatCard
          label="Active Guests"
          value={activeGuests}
          icon={Users}
          change="currently checked in"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 flex flex-col gap-5">
          <DataTable
            title="Recent Reservations"
            columns={recentColumns}
            rows={recentBookings}
            getRowKey={(r) => String(r.id)}
          />
          <LiveEventsCard />
        </div>

        <div className="flex flex-col gap-5">
          <DashboardCard className="p-5">
            <h2 className="font-serif text-base mb-4 text-mansio-ink">
              Occupancy
            </h2>
            {totalRooms === 0 ? (
              <p className="text-xs text-mansio-mocha">No rooms found.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-mansio-mocha mb-1.5">
                    <span>Occupied</span>
                    <span>
                      {occupiedRooms} / {totalRooms}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-mansio-ink/10">
                    <div
                      className="h-1.5 rounded-full bg-mansio-gold"
                      style={{
                        width: `${totalRooms ? (occupiedRooms / totalRooms) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  {[
                    {
                      label: 'Available',
                      value:
                        rooms?.filter((r) => r.status === 'AVAILABLE').length ??
                        0,
                      color: 'text-green-600',
                    },
                    {
                      label: 'Occupied',
                      value: occupiedRooms,
                      color: 'text-mansio-gold',
                    },
                    {
                      label: 'Dirty',
                      value:
                        rooms?.filter((r) => r.status === 'DIRTY').length ?? 0,
                      color: 'text-red-400',
                    },
                    {
                      label: 'Cleaning',
                      value:
                        rooms?.filter((r) => r.status === 'CLEANING').length ??
                        0,
                      color: 'text-blue-400',
                    },
                  ].map(({ label, value, color }) => (
                    <div
                      key={label}
                      className="text-center p-2 rounded-lg bg-mansio-linen"
                    >
                      <p className={`text-lg font-serif ${color}`}>{value}</p>
                      <p className="text-xs text-mansio-mocha mt-0.5">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </DashboardCard>

          <DashboardCard className="p-5">
            <h2 className="font-serif text-base mb-4 text-mansio-ink">
              Today's Overview
            </h2>
            <div className="space-y-3">
              {[
                {
                  label: 'Arriving',
                  value: arrivals?.length ?? 0,
                  color: 'bg-blue-100 text-blue-700',
                },
                {
                  label: 'Departing',
                  value: departures?.length ?? 0,
                  color: 'bg-amber-100 text-amber-700',
                },
                {
                  label: 'Staying',
                  value: activeGuests,
                  color: 'bg-green-100 text-green-700',
                },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-sm text-mansio-mocha">{label}</span>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${color}`}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </DashboardCard>

          <DashboardCard className="p-5">
            <h2 className="font-serif text-base mb-1 text-mansio-ink">
              Confirmed
            </h2>
            <p className="text-3xl font-serif text-mansio-gold mb-0.5">
              {reservations?.filter((r) => r.status === 'CONFIRMED').length ??
                0}
            </p>
            <p className="text-xs text-mansio-mocha">
              reservations pending check-in
            </p>
          </DashboardCard>
        </div>
      </div>
    </div>
  )
}
