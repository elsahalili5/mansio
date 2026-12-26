import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { BedDouble, BookOpen, Euro, Moon } from 'lucide-react'
import { requireRole } from '#/lib/route-guard'
import { Select } from '#/components/Select'
import { DataTable } from '#/modules/admin/components/DataTable'
import type { Column } from '#/modules/admin/components/DataTable'
import { StatCard } from '#/modules/admin/components/StatCard'
import { MonthlyBarChart } from '#/modules/reports/components/MonthlyBarChart'
import { TopServicesCard } from '#/modules/reports/components/TopServicesCard'
import { useYearReport } from '#/modules/reports/hooks/use-year-report'
import {
  formatLongMonth,
  formatMoney,
  formatPercent,
  formatWholeMoney,
} from '#/modules/reports/utils/format'
import { getAxisTicks } from '#/modules/reports/utils/get-axis-ticks'
import { ROLES } from '@mansio/shared'
import type { MonthReport } from '@mansio/shared'

export const Route = createFileRoute('/dashboard/reports/')({
  beforeLoad: ({ context }) => {
    requireRole(context.auth, {
      role: [ROLES.ADMIN, ROLES.MANAGER],
      redirectTo: '/dashboard',
    })
  },
  component: ReportsPage,
})

const CURRENT_YEAR = new Date().getFullYear()
// Next year is included because guests book ahead.
const YEARS = [1, 0, -1, -2, -3].map((offset) => CURRENT_YEAR + offset)
const OCCUPANCY_TICKS = [0, 25, 50, 75, 100]

const columns: Column<MonthReport>[] = [
  {
    key: 'month',
    header: 'Month',
    render: (m) => (
      <span className="text-sm font-medium text-mansio-ink">
        {formatLongMonth(m.month)}
      </span>
    ),
  },
  {
    key: 'revenue',
    header: 'Revenue',
    render: (m) => (
      <span className="text-sm text-mansio-mocha tabular-nums">
        {formatMoney(m.revenue)}
      </span>
    ),
  },
  {
    key: 'booked_nights',
    header: 'Booked Nights',
    render: (m) => (
      <span className="text-sm text-mansio-mocha tabular-nums">
        {m.booked_nights}
      </span>
    ),
  },
  {
    key: 'occupancy',
    header: 'Occupancy',
    render: (m) => (
      <span className="text-sm text-mansio-mocha tabular-nums">
        {formatPercent(m.occupancy)}
      </span>
    ),
  },
]

function ReportsPage() {
  const [year, setYear] = useState(CURRENT_YEAR)
  const {
    data: report,
    isLoading,
    isError,
    isPlaceholderData,
  } = useYearReport(year)

  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <label htmlFor="year" className="text-sm text-mansio-mocha">
          Year
        </label>
        <div className="w-28">
          <Select
            id="year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          Loading...
        </p>
      )}
      {isError && (
        <p className="text-sm text-center py-10 text-red-500">
          Failed to load the report.
        </p>
      )}
      {report && (
        <div
          className={`flex flex-col gap-5 transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Revenue"
              value={formatMoney(report.total_revenue)}
              icon={Euro}
              change="payments, without refunds"
            />
            <StatCard
              label="Occupancy"
              value={formatPercent(report.average_occupancy)}
              icon={BedDouble}
              change="average for the year"
            />
            <StatCard
              label="Reservations"
              value={report.total_reservations}
              icon={BookOpen}
              change="without cancelled and no-shows"
            />
            <StatCard
              label="Booked Nights"
              value={report.total_booked_nights}
              icon={Moon}
              change="all rooms together"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <MonthlyBarChart
              title="Revenue"
              subtitle={`Payments per month in ${report.year}, in euros`}
              data={report.months.map(({ month, revenue }) => ({
                month,
                value: revenue,
              }))}
              ticks={getAxisTicks(
                Math.max(...report.months.map(({ revenue }) => revenue)),
              )}
              formatValue={formatMoney}
              formatTick={formatWholeMoney}
              emptyMessage={`No payments in ${report.year}.`}
            />
            <MonthlyBarChart
              title="Occupancy"
              subtitle={`Booked nights out of all room nights in ${report.year}`}
              data={report.months.map(({ month, occupancy }) => ({
                month,
                value: occupancy,
              }))}
              ticks={OCCUPANCY_TICKS}
              formatValue={formatPercent}
              formatTick={formatPercent}
              emptyMessage={`No booked nights in ${report.year}.`}
            />
          </div>

          <TopServicesCard services={report.top_services} />

          <DataTable
            title="By Month"
            columns={columns}
            rows={report.months}
            getRowKey={(m) => String(m.month)}
          />
        </div>
      )}
    </>
  )
}
