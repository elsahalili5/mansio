import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { serviceOrdersApi } from '../api/service-orders-api'
import { reservationKeys } from '#/modules/reservation/hooks/use-reservations'
import type { CreateServiceOrderInput, CancelServiceOrderInput } from '@mansio/shared'
import { showErrorToast } from '#/lib/error-toast'

const keys = {
  all: ['service-orders'] as const,
  detail: (id: number) => ['service-orders', id] as const,
}

export function useServiceOrders() {
  return useQuery({ queryKey: keys.all, queryFn: serviceOrdersApi.getAll })
}

export function useCreateServiceOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateServiceOrderInput) => serviceOrdersApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.all })
      qc.invalidateQueries({ queryKey: reservationKeys.all })
    },
    onError: (error) => {
      showErrorToast(error)
    },
  })
}

export function useCancelServiceOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CancelServiceOrderInput }) =>
      serviceOrdersApi.cancel(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
    onError: (error) => {
      showErrorToast(error)
    },
  })
}

export function useMarkDelivered() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => serviceOrdersApi.markDelivered(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
    onError: (error) => {
      showErrorToast(error)
    },
  })
}
