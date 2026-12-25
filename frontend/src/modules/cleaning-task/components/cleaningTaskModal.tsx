import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useRooms } from '#/modules/rooms/room/hooks/use-rooms'
import { useStaff } from '#/modules/staff/hooks/use-staff'
import { useCleaningTaskForm } from '../hooks/use-cleaning-task-form'
import { RoomStatus, ROLES, type CreateCleaningTaskInput } from '@mansio/shared'

interface CleaningTaskModalProps {
  onClose: () => void
  onSubmit: (data: CreateCleaningTaskInput) => Promise<void>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function CleaningTaskModal({
  onClose,
  onSubmit,
  isPending,
  error,
  title = 'Assign Cleaning Task',
}: CleaningTaskModalProps) {
  const { data: rooms } = useRooms()
  const { data: staff } = useStaff()

  const dirtyRooms = rooms?.filter((r) => r.status === RoomStatus.DIRTY)

  const housekeepers = staff?.filter((s: any) =>
    s.user?.user_roles?.some((ur: any) => ur.role?.name === ROLES.HOUSEKEEPING),
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useCleaningTaskForm()

  const roomError = getFieldError<CreateCleaningTaskInput>({
    fieldName: 'room_id',
    formErrors: errors,
    backendError: error,
  })

  const staffError = getFieldError<CreateCleaningTaskInput>({
    fieldName: 'staff_id',
    formErrors: errors,
    backendError: error,
  })

  const notesError = getFieldError<CreateCleaningTaskInput>({
    fieldName: 'notes',
    formErrors: errors,
    backendError: error,
  })

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-md">
      <form
        onSubmit={handleSubmit(
          async (values) =>
            await onSubmit({
              ...values,
              due_date: values.due_date
                ? new Date(values.due_date).toISOString()
                : undefined,
            }),
        )}
        className="flex flex-col gap-4 mt-2"
      >
        <div>
          <label className={labelClass}>Room (Dirty Only) *</label>
          <Select
            {...register('room_id', { valueAsNumber: true })}
            error={!!roomError}
          >
            <option value="">Select a room...</option>
            {dirtyRooms?.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.room_number} — Floor {r.floor}
              </option>
            ))}
          </Select>
          {roomError && (
            <span className="text-xs text-red-500 mt-1">{roomError}</span>
          )}
          {dirtyRooms?.length === 0 && rooms && (
            <p className="text-xs text-amber-600 mt-1 italic">
              No dirty rooms available.
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Assign To (Housekeeper) *</label>
          <Select
            {...register('staff_id', { valueAsNumber: true })}
            error={!!staffError}
          >
            <option value="">Select housekeeper...</option>
            {housekeepers?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.user.first_name} {s.user.last_name}
              </option>
            ))}
          </Select>
          {staffError && (
            <span className="text-xs text-red-500 mt-1">{staffError}</span>
          )}
        </div>

        <Input
          label="Due Date"
          type="datetime-local"
          {...register('due_date', {
            setValueAs: (v) => (v === '' ? undefined : v),
          })}
        />

        <div>
          <label className={labelClass}>Notes</label>
          <Textarea
            {...register('notes')}
            rows={3}
            placeholder="e.g. Check minibar, change towels..."
          />
          {notesError && (
            <span className="text-xs text-red-500 mt-1">{notesError}</span>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-mansio-ink/5">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Assigning...' : 'Assign Task'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
