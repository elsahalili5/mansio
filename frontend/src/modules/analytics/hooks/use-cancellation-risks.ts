import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics-api'
import type { CancellationRisk } from '@mansio/shared'

const toRiskById = (risks: CancellationRisk[]) =>
  new Map(risks.map((risk) => [risk.reservation_id, risk]))

export function useCancellationRisks() {
  return useQuery({
    queryKey: ['analytics', 'cancellation-risks'] as const,
    queryFn: analyticsApi.getCancellationRisks,
    select: toRiskById,
  })
}
