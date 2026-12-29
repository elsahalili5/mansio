import { useInsights } from '../hooks/use-insights'
import { AnalyticsNotReady } from './AnalyticsNotReady'
import { CancellationsCard } from './CancellationsCard'
import { GuestGroupsTable } from './GuestGroupsTable'
import { ServiceDemandCard } from './ServiceDemandCard'
import { ServicePairsCard } from './ServicePairsCard'

export function GuestInsights() {
  const { data: insights, isLoading, isError } = useInsights()

  if (isLoading) {
    return (
      <p className="text-sm text-center py-10 text-mansio-mocha">Loading...</p>
    )
  }
  if (isError || !insights) {
    return (
      <p className="text-sm text-center py-10 text-red-500">
        Failed to load the guest insights.
      </p>
    )
  }
  if (insights.status === 'not_ready') return <AnalyticsNotReady />

  return (
    <section className="flex flex-col gap-5 mt-10">
      <div>
        <h2 className="font-serif text-xl text-mansio-ink">Guest Insights</h2>
        <p className="text-sm text-mansio-mocha">
          Patterns Spark found in all years together
        </p>
      </div>

      <div>
        <GuestGroupsTable groups={insights.guest_groups} />
        <p className="text-xs text-mansio-mocha mt-2">
          Averages per guest, grouped with k-means. Silhouette score{' '}
          {insights.silhouette.toFixed(2)}: 1 means clearly separate groups, 0
          means they overlap.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <CancellationsCard patterns={insights.booking_patterns} />
        <ServicePairsCard pairs={insights.service_pairs} />
      </div>
      <ServiceDemandCard demand={insights.service_demand} />
    </section>
  )
}
