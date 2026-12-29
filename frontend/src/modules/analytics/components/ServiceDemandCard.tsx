import { useState } from 'react'
import { Select } from '#/components/Select'
import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { getDemandTable } from '../utils/get-demand-table'
import type { DemandDimension, ServiceDemand } from '@mansio/shared'

const DIMENSIONS: { value: DemandDimension; label: string }[] = [
  { value: 'season', label: 'Season' },
  { value: 'room_type', label: 'Room type' },
  { value: 'country', label: 'Guest country' },
]
const MAX_SHADE = 45

interface ServiceDemandCardProps {
  demand: ServiceDemand[]
}

export function ServiceDemandCard({ demand }: ServiceDemandCardProps) {
  const [dimension, setDimension] = useState<DemandDimension>('season')
  const { segments, rows, max } = getDemandTable({ demand, dimension })

  return (
    <DashboardCard className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-serif text-base text-mansio-ink">
            Service Demand
          </h2>
          <p className="text-xs text-mansio-mocha">
            Orders per 100 stays, darker means more
          </p>
        </div>
        <div className="w-40">
          <Select
            aria-label="Compare services by"
            value={dimension}
            onChange={(e) => {
              const next = DIMENSIONS.find((d) => d.value === e.target.value)
              if (next) setDimension(next.value)
            }}
          >
            {DIMENSIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          No services ordered yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-separate border-spacing-0.5">
            <thead>
              <tr>
                <th className="text-left text-xs font-medium text-mansio-mocha p-2">
                  Service
                </th>
                {segments.map((segment) => (
                  <th
                    key={segment}
                    className="text-xs font-medium text-mansio-mocha p-2 first-letter:uppercase"
                  >
                    {segment}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ service, values }) => (
                <tr key={service}>
                  <th
                    scope="row"
                    className="text-left font-normal text-mansio-ink p-2 whitespace-nowrap"
                  >
                    {service}
                  </th>
                  {values.map(({ segment, value }) => (
                    <td
                      key={segment}
                      className="text-center tabular-nums text-mansio-ink rounded p-2"
                      style={{
                        backgroundColor: `color-mix(in srgb, var(--color-mansio-mocha) ${(value / max) * MAX_SHADE}%, transparent)`,
                      }}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  )
}
