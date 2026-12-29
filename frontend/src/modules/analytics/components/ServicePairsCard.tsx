import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatNumber } from '../utils/format'
import type { ServicePair } from '@mansio/shared'

const SHOWN_PAIRS = 6

interface ServicePairsCardProps {
  pairs: ServicePair[]
}

export function ServicePairsCard({ pairs }: ServicePairsCardProps) {
  return (
    <DashboardCard className="p-5">
      <h2 className="font-serif text-base text-mansio-ink">Ordered Together</h2>
      <p className="text-xs text-mansio-mocha mb-5">
        How often guests order both in one stay, compared to chance. 1.0× means
        no link.
      </p>

      {pairs.length === 0 ? (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          No services ordered together yet.
        </p>
      ) : (
        <ul className="divide-y divide-mansio-ink/10">
          {pairs
            .slice(0, SHOWN_PAIRS)
            .map(({ service_a, service_b, stays, lift }) => (
              <li
                key={`${service_a}|${service_b}`}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="text-mansio-ink">
                  {service_a} + {service_b}
                  <span className="block text-xs text-mansio-mocha">
                    {formatNumber(stays)} stays
                  </span>
                </span>
                <span className="font-medium text-mansio-ink tabular-nums">
                  {lift.toFixed(2)}×
                </span>
              </li>
            ))}
        </ul>
      )}
    </DashboardCard>
  )
}
