import { BedDouble, BookOpen, CalendarDays, Euro } from 'lucide-react'
import { StatCard } from '#/modules/admin/components/StatCard'
import { MonthlyBarChart } from '#/modules/reports/components/MonthlyBarChart'
import {
  formatMoney,
  formatPercent,
  formatWholeMoney,
} from '#/modules/reports/utils/format'
import { getAxisTicks } from '#/modules/reports/utils/get-axis-ticks'
import { formatDateTime, formatNumber, formatWeek } from '../utils/format'
import { getYearTotals } from '../utils/get-year-totals'
import { BusiestWeeksCard } from './BusiestWeeksCard'
import { OccupancyByRoomTypeCard } from './OccupancyByRoomTypeCard'
import type { AnalyticsResponse } from '@mansio/shared'

const PERCENT_TICKS = [0, 25, 50, 75, 100]

interface YearAnalyticsProps {
  analytics: Extract<AnalyticsResponse, { status: 'ready' }>
}

export function YearAnalytics({ analytics }: YearAnalyticsProps) {
  const { year, months, room_types, peak_weeks, last_run } = analytics
  const totals = getYearTotals({ months, roomTypes: room_types })
  const busiestWeek = peak_weeks.at(0)
  const arrivals = months.map((m) => ({
    month: m.month,
    value: m.hotel_arrivals + m.partner_arrivals,
  }))

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Payments Received"
          value={formatMoney(totals.revenue)}
          icon={Euro}
          change="without refunds"
        />
        <StatCard
          label="Occupancy"
          value={formatPercent(totals.occupancy)}
          icon={BedDouble}
          change="full year, all rooms"
        />
        <StatCard
          label="Arrivals"
          value={formatNumber(totals.hotelArrivals + totals.partnerArrivals)}
          icon={BookOpen}
          change={`${formatNumber(totals.partnerArrivals)} from partner`}
        />
        <StatCard
          label="Busiest Week"
          value={busiestWeek ? formatWeek(busiestWeek.week_start) : 'None'}
          icon={CalendarDays}
          change={busiestWeek ? `${busiestWeek.arrivals} arrivals` : undefined}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <MonthlyBarChart
          title="Payments Received"
          subtitle={`By payment date in ${year}, in euros`}
          data={months.map((m) => ({ month: m.month, value: m.revenue }))}
          ticks={getAxisTicks(Math.max(...months.map((m) => m.revenue)))}
          formatValue={formatMoney}
          formatTick={formatWholeMoney}
          emptyMessage={`No payments in ${year}.`}
        />
        <MonthlyBarChart
          title="Arrivals"
          subtitle={`Reservations by check-in month in ${year}, hotel and partner`}
          data={arrivals}
          ticks={getAxisTicks(Math.max(...arrivals.map((a) => a.value)))}
          formatValue={formatNumber}
          formatTick={formatNumber}
          emptyMessage={`No arrivals in ${year}.`}
        />
        <MonthlyBarChart
          title="Room Occupancy"
          subtitle="Booked nights out of all room nights"
          data={months.map((m) => ({ month: m.month, value: m.occupancy }))}
          ticks={PERCENT_TICKS}
          formatValue={formatPercent}
          formatTick={formatPercent}
          emptyMessage={`No booked nights in ${year}.`}
        />
        <MonthlyBarChart
          title="Capacity Use"
          subtitle="Guests out of all guest places, lower when rooms are not full"
          data={months.map((m) => ({ month: m.month, value: m.capacity }))}
          ticks={PERCENT_TICKS}
          formatValue={formatPercent}
          formatTick={formatPercent}
          emptyMessage={`No booked nights in ${year}.`}
        />
        <BusiestWeeksCard weeks={peak_weeks} />
        <OccupancyByRoomTypeCard roomTypes={room_types} />
      </div>

      <p className="text-xs text-mansio-mocha">
        Calculated with Spark {last_run.spark_version} on{' '}
        {formatDateTime(last_run.run_at)}, from{' '}
        {formatNumber(last_run.reservations_read)} reservations and{' '}
        {formatNumber(last_run.payments_read)} payments. Newer bookings show
        after the next run.
      </p>
    </div>
  )
}
