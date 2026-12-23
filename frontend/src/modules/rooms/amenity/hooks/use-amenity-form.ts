import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createAmenitySchema, type CreateAmenityInput, type AmenityResponse } from '@mansio/shared/rooms'

export function useAmenityForm(defaultValues?: Partial<AmenityResponse>) {
  return useForm<CreateAmenityInput>({
    defaultValues: defaultValues
      ? { name: defaultValues.name, icon: defaultValues.icon ?? undefined }
      : { name: '', icon: '' },
    resolver: zodResolver(createAmenitySchema),
  })
}
