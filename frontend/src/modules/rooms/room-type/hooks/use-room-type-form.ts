import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  createRoomTypeSchema,
  type CreateRoomTypeInput,
  type RoomTypeResponse,
} from '@mansio/shared/rooms'

export function useRoomTypeForm(defaultValues?: Partial<RoomTypeResponse>) {
  return useForm<CreateRoomTypeInput>({
    defaultValues: defaultValues
      ? {
          name: defaultValues.name,
          description: defaultValues.description ?? undefined,
          base_price: defaultValues.base_price ? Number(defaultValues.base_price) : undefined,
          max_occupancy: defaultValues.max_occupancy,
          size_m2: defaultValues.size_m2 ?? undefined,
        }
      : undefined,
    resolver: zodResolver(createRoomTypeSchema),
  })
}