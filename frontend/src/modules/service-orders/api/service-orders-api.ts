import { apiClient } from '#/api/client'
import type { ServiceOrderResponse, CreateServiceOrderInput, CancelServiceOrderInput } from '@mansio/shared'

export const serviceOrdersApi = {
  getAll: () => apiClient.get<ServiceOrderResponse[]>('/service-orders'),

  create: (data: CreateServiceOrderInput) =>
    apiClient.post<ServiceOrderResponse, CreateServiceOrderInput>('/service-orders', data),

  getById: (id: number) => apiClient.get<ServiceOrderResponse>(`/service-orders/${id}`),

  cancel: (id: number, data: CancelServiceOrderInput) =>
    apiClient.post<ServiceOrderResponse, CancelServiceOrderInput>(`/service-orders/${id}/cancel`, data),

  markDelivered: (id: number) =>
    apiClient.post<ServiceOrderResponse, Record<string, never>>(`/service-orders/${id}/mark-delivered`, {}),
}
