import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics-api'

export function useCancellationModel() {
  return useQuery({
    queryKey: ['analytics', 'cancellation-model'] as const,
    queryFn: analyticsApi.getCancellationModel,
  })
}
