import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { maintenanceApi } from '../api/maintenance-api'
import { showErrorToast } from '#/lib/error-toast'

export const maintenanceKeys = {
  all: ['maintenance-requests'] as const,
}

export function useMaintenanceRequests() {
  return useQuery({
    queryKey: maintenanceKeys.all,
    queryFn: maintenanceApi.getAll,
  })
}

export function useCreateMaintenanceRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: maintenanceApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}

export function useUpdateMaintenanceStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: maintenanceApi.updateStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}

export function useAssignMaintenanceRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: maintenanceApi.assign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}

export function useDeleteMaintenanceRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: maintenanceApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}
