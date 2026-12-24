import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { updateGuestSchema } from '@mansio/shared/guest'
import type { UpdateGuestInput, GuestResponse } from '@mansio/shared'

export function useGuestForm(defaultValues?: GuestResponse) {
  return useForm<UpdateGuestInput>({
    defaultValues: defaultValues
      ? {
          first_name: defaultValues.user.first_name ?? undefined,
          last_name: defaultValues.user.last_name ?? undefined,
          email: defaultValues.user.email ?? undefined,
          phone_number: defaultValues.phone_number ?? undefined,
          address: defaultValues.address ?? undefined,
          city: defaultValues.city ?? undefined,
          country: defaultValues.country ?? undefined,
          passport_number: defaultValues.passport_number ?? undefined,
          date_of_birth: defaultValues.date_of_birth
            ? new Date(defaultValues.date_of_birth).toISOString().split('T')[0]
            : undefined,
        }
      : undefined,
    resolver: zodResolver(updateGuestSchema),
  })
}
