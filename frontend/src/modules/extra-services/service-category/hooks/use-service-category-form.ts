import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createServiceCategorySchema } from '@mansio/shared/extra-services'
import type { CreateServiceCategoryInput, ServiceCategoryResponse } from '@mansio/shared'

export function useServiceCategoryForm(defaultValues?: Partial<ServiceCategoryResponse>) {
  return useForm<CreateServiceCategoryInput>({
    defaultValues: defaultValues
      ? {
          name: defaultValues.name,
          description: defaultValues.description ?? undefined,
          sort_order: defaultValues.sort_order ?? 0,
          is_active: defaultValues.is_active ?? true,
        }
      : { sort_order: 0, is_active: true },
    resolver: zodResolver(createServiceCategorySchema),
  })
}
