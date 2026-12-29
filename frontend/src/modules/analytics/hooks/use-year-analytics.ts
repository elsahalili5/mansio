import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics-api'

export const analyticsKeys = {
  year: (year: number) => ['analytics', year] as const,
}

export function useYearAnalytics(year: number) {
  return useQuery({
    queryKey: analyticsKeys.year(year),
    queryFn: () => analyticsApi.getYear(year),
    placeholderData: keepPreviousData,
  })
}
