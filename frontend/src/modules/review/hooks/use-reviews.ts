import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reviewApi } from '../api/review-api'
import { reservationKeys } from '#/modules/reservation/hooks/use-reservations'
import { showErrorToast } from '#/lib/error-toast'
import type { ReservationResponse } from '@mansio/shared'

export const reviewKeys = {
  all: ['reviews'] as const,
}

export function useReviews() {
  return useQuery({
    queryKey: reviewKeys.all,
    queryFn: reviewApi.getAll,
  })
}

export function useCreateReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reviewApi.create,
    onSuccess: (review) => {
      queryClient.setQueryData<ReservationResponse[]>(
        reservationKeys.my,
        (reservations) =>
          reservations?.map((r) =>
            r.id === review.reservation_id
              ? { ...r, review: { id: review.id } }
              : r,
          ),
      )
    },
  })
}

export function useApproveReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reviewApi.approve,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}

export function useDeleteReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reviewApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.all })
    },
    onError: (error) => showErrorToast(error),
  })
}
