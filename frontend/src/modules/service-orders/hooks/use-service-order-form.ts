import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { CreateServiceOrderInput } from '@mansio/shared'
import { createServiceOrderSchema } from '@mansio/shared/service-orders'

export function useServiceOrderForm() {
  return useForm<CreateServiceOrderInput>({
    defaultValues: { quantity: 1 },
    resolver: zodResolver(createServiceOrderSchema),
  })
}
