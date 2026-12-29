import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics-api'

export function useInsights() {
  return useQuery({
    queryKey: ['analytics', 'insights'] as const,
    queryFn: analyticsApi.getInsights,
  })
}
