import { useState } from 'react'
import { Select } from '#/components/Select'
import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatPercent } from '#/modules/reports/utils/format'
import { formatNumber } from '../utils/format'
import type { BookingPattern, BookingPatternKind } from '@mansio/shared'

const KINDS: { value: BookingPatternKind; label: string }[] = [
  { value: 'lead_time', label: 'Days booked ahead' },
  { value: 'stay_length', label: 'Length of stay' },
  { value: 'country', label: 'Guest country' },
]

interface CancellationsCardProps {
  patterns: BookingPattern[]
}

export function CancellationsCard({ patterns }: CancellationsCardProps) {
  const [kind, setKind] = useState<BookingPatternKind>('lead_time')
  const rows = patterns.filter(({ pattern }) => pattern === kind)
  const maxRate = Math.max(...rows.map(({ cancel_rate }) => cancel_rate), 1)

  return (
    <DashboardCard className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-serif text-base text-mansio-ink">
            Cancellation Rate
          </h2>
          <p className="text-xs text-mansio-mocha">
            Past bookings, hotel and partner
          </p>
        </div>
        <div className="w-48">
          <Select
            aria-label="Compare cancellations by"
            value={kind}
            onChange={(e) => {
              const next = KINDS.find(({ value }) => value === e.target.value)
              if (next) setKind(next.value)
            }}
          >
            {KINDS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <ul className="space-y-4">
        {rows.map(({ label, bookings, cancelled, cancel_rate }) => (
          <li key={label}>
            <div className="flex justify-between gap-3 text-sm mb-1.5">
              <span className="text-mansio-ink">
                {label}{' '}
                <span className="text-xs text-mansio-mocha">
                  {formatNumber(cancelled)} of {formatNumber(bookings)}
                </span>
              </span>
              <span className="font-medium text-mansio-ink tabular-nums">
                {formatPercent(cancel_rate)}
              </span>
            </div>
            <div
              className="h-2 rounded-r bg-mansio-mocha"
              style={{ width: `${(cancel_rate / maxRate) * 100}%` }}
            />
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
