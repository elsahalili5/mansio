import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { reportsApi } from '../api/reports-api'

export const reportKeys = {
  year: (year: number) => ['reports', year] as const,
}

export function useYearReport(year: number) {
  return useQuery({
    queryKey: reportKeys.year(year),
    queryFn: () => reportsApi.getYear(year),
    placeholderData: keepPreviousData,
  })
}
