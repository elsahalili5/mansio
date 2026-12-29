import { apiClient } from '#/api/client'
import type { AnalyticsResponse, InsightsResponse } from '@mansio/shared'

export const analyticsApi = {
  getYear: (year: number) =>
    apiClient.get<AnalyticsResponse>('/analytics', { params: { year } }),
  getInsights: () => apiClient.get<InsightsResponse>('/analytics/insights'),
}
