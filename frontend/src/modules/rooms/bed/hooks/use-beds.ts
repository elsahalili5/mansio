import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bedApi } from '../api/bed-api'
import { showErrorToast } from '#/lib/error-toast'

export const bedKeys = {
  all: ['beds'] as const,
  detail: (id: number) => ['beds', id] as const,
}

export function useBeds() {
  return useQuery({
    queryKey: bedKeys.all,
    queryFn: bedApi.getAll,
  })
}

export function useCreateBed() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: bedApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bedKeys.all })
    },
    onError: (error) => showErrorToast(error)
  })
}

export function useUpdateBed() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: bedApi.update,
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: bedKeys.all })
      queryClient.invalidateQueries({ queryKey: bedKeys.detail(id) })
    },
    onError: (error) => showErrorToast(error)
  })
}

export function useDeleteBed() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => bedApi.delete(id), 
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bedKeys.all })
    },
    onError: (error) => showErrorToast(error)
  })
}
