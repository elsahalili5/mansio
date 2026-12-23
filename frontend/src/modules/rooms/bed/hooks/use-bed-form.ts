import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createBedSchema, type CreateBedInput, type BedResponse } from '@mansio/shared/rooms'

export function useBedForm(defaultValues?: Partial<BedResponse>) {
  return useForm<CreateBedInput>({
    defaultValues: defaultValues
      ? { name: defaultValues.name, capacity: defaultValues.capacity }
      : { name: '', capacity: undefined },
    resolver: zodResolver(createBedSchema),
  })
}