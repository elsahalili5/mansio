import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createGuestSchema } from '@mansio/shared'
import type { CreateGuestInput } from '@mansio/shared'

export function useCreateGuestForm() {
  return useForm<CreateGuestInput>({
    resolver: zodResolver(createGuestSchema),
  })
}
