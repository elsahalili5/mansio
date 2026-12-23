import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useRoomTypes } from '#/modules/rooms/room-type/hooks/use-room-types'
import { useRoomForm } from '../hooks/use-room-form'
import { RoomStatus } from '@mansio/shared'
import type { CreateRoomInput, RoomResponse } from '@mansio/shared'

interface RoomModalProps {
  onClose: () => void
  onSubmit: (data: CreateRoomInput) => Promise<void>
  defaultValues?: Partial<RoomResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function RoomModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Room',
}: RoomModalProps) {
  const { data: roomTypes } = useRoomTypes()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useRoomForm(defaultValues)

  const roomTypeError = getFieldError<CreateRoomInput>({
    fieldName: 'room_type_id',
    formErrors: errors,
    backendError: error,
  })

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-sm">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <Input
          label="Room Number *"
          {...register('room_number')}
          error={getFieldError<CreateRoomInput>({
            fieldName: 'room_number',
            formErrors: errors,
            backendError: error,
          })}
          placeholder="e.g. 101"
        />

        <Input
          label="Floor *"
          type="number"
          min={0}
          {...register('floor', { valueAsNumber: true })}
          error={getFieldError<CreateRoomInput>({
            fieldName: 'floor',
            formErrors: errors,
            backendError: error,
          })}
          placeholder="1"
        />

        <div>
          <label className={labelClass}>Room Type *</label>
          <Select
            {...register('room_type_id', { valueAsNumber: true })}
            error={!!roomTypeError}
          >
            <option value="">Select room type...</option>
            {roomTypes?.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.name}
              </option>
            ))}
          </Select>
          {roomTypeError && <p className="text-xs text-red-500 mt-1">{roomTypeError}</p>}
        </div>

        <div>
          <label className={labelClass}>Status</label>
          <Select {...register('status')}>
            {Object.values(RoomStatus).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>

        

        <div className="flex justify-end gap-3 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}