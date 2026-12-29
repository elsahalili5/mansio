import { DashboardCard } from '#/modules/admin/components/DashboardCard'

export function AnalyticsNotReady() {
  return (
    <DashboardCard className="p-8 text-center">
      <h2 className="font-serif text-base text-mansio-ink mb-2">
        No analytics yet
      </h2>
      <p className="text-sm text-mansio-mocha mb-4">
        Run the ETL and then the Spark job from the project folder:
      </p>
      <pre className="inline-block max-w-full overflow-x-auto text-left text-xs p-4 rounded-lg bg-mansio-espresso text-mansio-cream">
        {'docker compose run --rm etl\ndocker compose run --rm spark'}
      </pre>
    </DashboardCard>
  )
}
