import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useRooms } from '#/modules/rooms/room/hooks/use-rooms'
import { useMaintenanceForm } from '../hooks/use-maintenance-form'
import {
  MaintenancePriority
  
} from '@mansio/shared'
import type {CreateMaintenanceRequestInput} from '@mansio/shared';

interface MaintenanceModalProps {
  onClose: () => void
  onSubmit: (data: CreateMaintenanceRequestInput) => void
  isPending: boolean
  error: unknown
}

export function MaintenanceModal({
  onClose,
  onSubmit,
  isPending,
  error,
}: MaintenanceModalProps) {
  const { data: rooms } = useRooms()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useMaintenanceForm()

  const fieldError = (fieldName: keyof CreateMaintenanceRequestInput) =>
    getFieldError<CreateMaintenanceRequestInput>({
      fieldName,
      formErrors: errors,
      backendError: error,
    })

  const roomError = fieldError('room_id')
  const descriptionError = fieldError('description')

  return (
    <Modal title="Report a Problem" onClose={onClose} maxWidth="max-w-md">
      <form
        onSubmit={handleSubmit((values) => onSubmit(values))}
        className="flex flex-col gap-4 mt-2"
      >
        <div>
          <label htmlFor="room_id" className={labelClass}>
            Room *
          </label>
          <Select
            id="room_id"
            {...register('room_id', { valueAsNumber: true })}
            error={!!roomError}
          >
            <option value="">Select a room...</option>
            {rooms?.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.room_number} — Floor {r.floor}
              </option>
            ))}
          </Select>
          {roomError && (
            <span className="text-xs text-red-500 mt-1">{roomError}</span>
          )}
        </div>

        <Input
          id="title"
          label="Title *"
          {...register('title')}
          error={fieldError('title')}
          placeholder="e.g. AC not cooling"
        />

        <div>
          <label htmlFor="priority" className={labelClass}>
            Priority *
          </label>
          <Select id="priority" {...register('priority')}>
            <option value={MaintenancePriority.LOW}>Low</option>
            <option value={MaintenancePriority.MEDIUM}>Medium</option>
            <option value={MaintenancePriority.HIGH}>High</option>
          </Select>
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>
            Description
          </label>
          <Textarea
            id="description"
            {...register('description')}
            rows={3}
            placeholder="What is broken, and since when?"
          />
          {descriptionError && (
            <span className="text-xs text-red-500 mt-1">
              {descriptionError}
            </span>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-mansio-ink/5">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : 'Report'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
