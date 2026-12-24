import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createStaffSchema } from '@mansio/shared'
import type { CreateStaffInput } from '@mansio/shared'

export function useCreateStaffForm() {
  return useForm<CreateStaffInput>({
    resolver: zodResolver(createStaffSchema),
  })
}
