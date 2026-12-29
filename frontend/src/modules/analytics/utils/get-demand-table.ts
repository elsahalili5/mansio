import type { DemandDimension, ServiceDemand } from '@mansio/shared'

interface DemandTableParams {
  demand: ServiceDemand[]
  dimension: DemandDimension
}

const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter']

export const getDemandTable = ({ demand, dimension }: DemandTableParams) => {
  const cells = demand.filter((cell) => cell.dimension === dimension)
  const segments = [...new Set(cells.map(({ segment }) => segment))].sort(
    (a, b) =>
      SEASON_ORDER.indexOf(a) - SEASON_ORDER.indexOf(b) || a.localeCompare(b),
  )
  const rows = [...new Set(cells.map(({ service }) => service))].map(
    (service) => ({
      service,
      values: segments.map((segment) => ({
        segment,
        // Spark leaves out services nobody in the segment ordered.
        value:
          cells.find((c) => c.service === service && c.segment === segment)
            ?.orders_per_100_stays ?? 0,
      })),
    }),
  )

  return {
    segments,
    rows,
    max: Math.max(...cells.map((cell) => cell.orders_per_100_stays), 1),
  }
}
