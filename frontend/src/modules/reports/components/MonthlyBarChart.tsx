import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatLongMonth, formatShortMonth } from '../utils/format'

interface MonthlyBarChartProps {
  title: string
  subtitle: string
  data: { month: number; value: number }[]
  ticks: number[]
  formatValue: (value: number) => string
  formatTick: (value: number) => string
  emptyMessage: string
}

export function MonthlyBarChart({
  title,
  subtitle,
  data,
  ticks,
  formatValue,
  formatTick,
  emptyMessage,
}: MonthlyBarChartProps) {
  const maxTick = Math.max(...ticks)
  const isEmpty = data.every(({ value }) => value === 0)

  return (
    <DashboardCard className="p-5">
      <h2 className="font-serif text-base text-mansio-ink">{title}</h2>
      <p className="text-xs text-mansio-mocha mb-10">{subtitle}</p>

      {isEmpty ? (
        <p className="text-sm text-center py-20 text-mansio-mocha">
          {emptyMessage}
        </p>
      ) : (
        <div className="flex gap-3">
          <div className="flex flex-col-reverse justify-between h-52 text-xs text-mansio-mocha text-right tabular-nums">
            {ticks.map((tick) => (
              <span key={tick} className="h-0 leading-none -translate-y-1.5">
                {formatTick(tick)}
              </span>
            ))}
          </div>

          <div className="flex-1 min-w-0">
            <div className="relative h-52">
              <div className="absolute inset-0 flex flex-col justify-between">
                {ticks.map((tick) => (
                  <div key={tick} className="h-px bg-mansio-ink/10" />
                ))}
              </div>

              <div className="absolute inset-0 flex">
                {data.map(({ month, value }) => (
                  <div
                    key={month}
                    role="img"
                    tabIndex={0}
                    aria-label={`${formatLongMonth(month)}: ${formatValue(value)}`}
                    className="group relative flex-1 flex items-end justify-center px-0.5 focus:outline-none"
                  >
                    <div
                      className="w-full max-w-6 rounded-t bg-mansio-mocha group-hover:bg-mansio-espresso group-focus-visible:bg-mansio-espresso transition-colors"
                      style={{ height: `${(value / maxTick) * 100}%` }}
                    />
                    <div
                      className="pointer-events-none absolute z-10 left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg bg-mansio-espresso text-mansio-cream text-center whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                      style={{ bottom: `${(value / maxTick) * 100}%` }}
                    >
                      <p className="text-sm font-semibold">
                        {formatValue(value)}
                      </p>
                      <p className="text-xs opacity-80">
                        {formatLongMonth(month)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex mt-2 text-xs text-mansio-mocha" aria-hidden>
              {data.map(({ month }) => (
                <span
                  key={month}
                  className="flex-1 min-w-0 flex justify-center max-sm:even:invisible"
                >
                  {formatShortMonth(month)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
