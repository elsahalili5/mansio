import { apiClient } from '#/api/client'
import type {
  AssignMaintenanceRequestInput,
  CreateMaintenanceRequestInput,
  MaintenanceRequestResponse,
  UpdateMaintenanceStatusInput,
} from '@mansio/shared'

export const maintenanceApi = {
  getAll: () =>
    apiClient.get<MaintenanceRequestResponse[]>('/maintenance-requests'),
  create: (data: CreateMaintenanceRequestInput) =>
    apiClient.post<MaintenanceRequestResponse, CreateMaintenanceRequestInput>(
      '/maintenance-requests',
      data,
    ),
  updateStatus: ({
    id,
    data,
  }: {
    id: number
    data: UpdateMaintenanceStatusInput
  }) =>
    apiClient.patch<MaintenanceRequestResponse, UpdateMaintenanceStatusInput>(
      `/maintenance-requests/${id}/status`,
      data,
    ),
  assign: ({
    id,
    data,
  }: {
    id: number
    data: AssignMaintenanceRequestInput
  }) =>
    apiClient.patch<MaintenanceRequestResponse, AssignMaintenanceRequestInput>(
      `/maintenance-requests/${id}/assign`,
      data,
    ),
  delete: (id: number) =>
    apiClient.delete<void>(`/maintenance-requests/${id}`),
}
