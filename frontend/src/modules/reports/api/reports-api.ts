import { apiClient } from '#/api/client'
import type { YearReportResponse } from '@mansio/shared'

export const reportsApi = {
  getYear: (year: number) =>
    apiClient.get<YearReportResponse>('/reports', { params: { year } }),
}
