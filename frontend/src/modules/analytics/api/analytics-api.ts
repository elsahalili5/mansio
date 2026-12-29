import { apiClient } from '#/api/client'
import type {
  AnalyticsResponse,
  CancellationModelResponse,
  CancellationRisk,
  InsightsResponse,
} from '@mansio/shared'

export const analyticsApi = {
  getYear: (year: number) =>
    apiClient.get<AnalyticsResponse>('/analytics', { params: { year } }),
  getInsights: () => apiClient.get<InsightsResponse>('/analytics/insights'),
  getCancellationModel: () =>
    apiClient.get<CancellationModelResponse>('/analytics/cancellation-model'),
  getCancellationRisks: () =>
    apiClient.get<CancellationRisk[]>('/analytics/cancellation-risks'),
}
