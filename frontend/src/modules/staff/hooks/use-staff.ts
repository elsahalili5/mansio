import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { staffApi } from '../api/staff-api'
import { userApi } from '#/modules/users/api/user-api'
import { showErrorToast } from '#/lib/error-toast'

export const staffKeys = {
  all: ['staff'] as const,
  detail: (id: number) => ['staff', id] as const,
}

export function useStaff() {
  return useQuery({
    queryKey: staffKeys.all,
    queryFn: staffApi.getAll,
  })
}

export function useStaffMember(id: number) {
  return useQuery({
    queryKey: staffKeys.detail(id),
    queryFn: () => staffApi.getById(id),
  })
}

export function useUpdateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: staffApi.update,
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all })
      queryClient.invalidateQueries({ queryKey: staffKeys.detail(id) })
    },
    onError: (error) => {
      showErrorToast(error)
    },
  })
}

export function useCreateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: userApi.createStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all })
    },
    onError: (error) => {
      showErrorToast(error)
    },
  })
}

export function useDeleteStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: staffApi.deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all })
    },
    onError: (error) => {
      showErrorToast(error)
    },
  })
}
