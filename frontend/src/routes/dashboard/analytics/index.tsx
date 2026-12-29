import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '#/lib/route-guard'
import { Select } from '#/components/Select'
import { AnalyticsNotReady } from '#/modules/analytics/components/AnalyticsNotReady'
import { CancellationModel } from '#/modules/analytics/components/CancellationModel'
import { GuestInsights } from '#/modules/analytics/components/GuestInsights'
import { YearAnalytics } from '#/modules/analytics/components/YearAnalytics'
import { useYearAnalytics } from '#/modules/analytics/hooks/use-year-analytics'
import { ROLES } from '@mansio/shared'

export const Route = createFileRoute('/dashboard/analytics/')({
  beforeLoad: ({ context }) => {
    requireRole(context.auth, {
      role: [ROLES.ADMIN, ROLES.MANAGER],
      redirectTo: '/dashboard',
    })
  },
  component: AnalyticsPage,
})

const CURRENT_YEAR = new Date().getFullYear()

function AnalyticsPage() {
  const [year, setYear] = useState(CURRENT_YEAR)
  const {
    data: analytics,
    isLoading,
    isError,
    isPlaceholderData,
  } = useYearAnalytics(year)

  if (isLoading) {
    return (
      <p className="text-sm text-center py-10 text-mansio-mocha">Loading...</p>
    )
  }
  if (isError || !analytics) {
    return (
      <p className="text-sm text-center py-10 text-red-500">
        Failed to load the analytics.
      </p>
    )
  }
  if (analytics.status === 'not_ready') return <AnalyticsNotReady />

  const years = [...new Set([year, ...analytics.years])].sort((a, b) => b - a)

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
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div
        className={`transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}
      >
        <YearAnalytics analytics={analytics} />
      </div>

      <GuestInsights />
      <CancellationModel />
    </>
  )
}
