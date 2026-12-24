import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createExtraServiceSchema } from '@mansio/shared/extra-services'
import type { CreateExtraServiceInput, ExtraServiceResponse } from '@mansio/shared'

export function useExtraServiceForm(defaultValues?: Partial<ExtraServiceResponse>) {
  return useForm<CreateExtraServiceInput>({
    defaultValues: defaultValues
      ? {
          name: defaultValues.name,
          description: defaultValues.description ?? undefined,
          price: Number(defaultValues.price) ?? 0,
          is_active: defaultValues.is_active ?? true,
          is_available_24h: defaultValues.is_available_24h ?? false,
          available_from: defaultValues.available_from ?? '',
          available_until: defaultValues.available_until ?? '',
          category_id: defaultValues.category?.id,
        }
      : { is_active: true, is_available_24h: false, available_from: '', available_until: '' },
    resolver: zodResolver(createExtraServiceSchema),
  })
}
