import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatWeek } from '../utils/format'
import type { PeakWeek } from '@mansio/shared'

interface BusiestWeeksCardProps {
  weeks: PeakWeek[]
}

export function BusiestWeeksCard({ weeks }: BusiestWeeksCardProps) {
  const maxArrivals = Math.max(...weeks.map(({ arrivals }) => arrivals), 1)

  return (
    <DashboardCard className="p-5">
      <h2 className="font-serif text-base text-mansio-ink">Busiest Weeks</h2>
      <p className="text-xs text-mansio-mocha mb-5">
        Reservations arriving that week, hotel and partner bookings
      </p>

      {weeks.length === 0 ? (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          No arrivals this year.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {weeks.map(({ rank, week_start, arrivals }) => (
            <li key={week_start} className="flex items-center gap-3 text-sm">
              <span className="w-5 text-right text-mansio-mocha tabular-nums">
                {rank}
              </span>
              <span className="w-32 shrink-0 text-mansio-ink">
                {formatWeek(week_start)}
              </span>
              <span className="flex-1">
                <span
                  className="block h-2 rounded-r bg-mansio-mocha"
                  style={{ width: `${(arrivals / maxArrivals) * 100}%` }}
                />
              </span>
              <span className="w-8 text-right font-medium text-mansio-ink tabular-nums">
                {arrivals}
              </span>
            </li>
          ))}
        </ol>
      )}
    </DashboardCard>
  )
}
