import { DashboardCard } from '#/modules/admin/components/DashboardCard'
import { formatMoney } from '../utils/format'
import type { ServiceReport } from '@mansio/shared'

interface TopServicesCardProps {
  services: ServiceReport[]
}

export function TopServicesCard({ services }: TopServicesCardProps) {
  const maxRevenue = Math.max(...services.map(({ revenue }) => revenue), 1)

  return (
    <DashboardCard className="p-5">
      <h2 className="font-serif text-base text-mansio-ink">Top Services</h2>
      <p className="text-xs text-mansio-mocha mb-5">
        Delivered orders, by revenue
      </p>

      {services.length === 0 ? (
        <p className="text-sm text-center py-10 text-mansio-mocha">
          No services delivered this year.
        </p>
      ) : (
        <ul className="space-y-4">
          {services.map(({ id, name, quantity, revenue }) => (
            <li key={id}>
              <div className="flex justify-between gap-3 text-sm mb-1.5">
                <span className="text-mansio-mocha truncate" title={name}>
                  {name} × {quantity}
                </span>
                <span className="font-medium text-mansio-ink">
                  {formatMoney(revenue)}
                </span>
              </div>
              <div
                className="h-2 rounded-r bg-mansio-mocha"
                style={{ width: `${(revenue / maxRevenue) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
