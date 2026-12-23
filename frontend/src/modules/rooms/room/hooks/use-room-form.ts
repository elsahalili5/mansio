import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createRoomSchema, type CreateRoomInput, type RoomResponse } from '@mansio/shared/rooms'

export function useRoomForm(defaultValues?: Partial<RoomResponse>) {
  return useForm<CreateRoomInput>({
    defaultValues: defaultValues
      ? {
          room_number: defaultValues.room_number,
          floor: defaultValues.floor,
          room_type_id: defaultValues.room_type?.id,
          status: defaultValues.status,
        }
      : { status: 'AVAILABLE' },
    resolver: zodResolver(createRoomSchema),
  })
}