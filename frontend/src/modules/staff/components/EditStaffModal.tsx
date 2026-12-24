import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useStaffForm } from '../hooks/use-staff-form'
import type { EditStaffInput } from '../hooks/use-staff-form'
import type { StaffResponse } from '@mansio/shared'

interface EditStaffModalProps {
  onClose: () => void
  onSubmit: (data: EditStaffInput) => Promise<void>
  defaultValues?: StaffResponse
  isPending?: boolean
  error?: unknown
}

export function EditStaffModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
}: EditStaffModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useStaffForm(defaultValues)

  return (
    <Modal title="Edit Staff" onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              label="First Name"
              {...register('first_name')}
              placeholder="John"
              error={getFieldError<EditStaffInput>({
                fieldName: 'first_name',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
          <div className="flex-1">
            <Input
              label="Last Name"
              {...register('last_name')}
              placeholder="Doe"
              error={getFieldError<EditStaffInput>({
                fieldName: 'last_name',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
        </div>

        <Input
          label="Email"
          {...register('email')}
          type="email"
          placeholder="john@example.com"
          error={getFieldError<EditStaffInput>({
            fieldName: 'email',
            formErrors: errors,
            backendError: error,
          })}
        />

        <Input
          label="Phone Number"
          {...register('phone_number')}
          type="tel"
          placeholder="+383 44 000 000"
          error={getFieldError<EditStaffInput>({
            fieldName: 'phone_number',
            formErrors: errors,
            backendError: error,
          })}
        />

        <div>
          <label className={labelClass}>Role</label>
          <Select {...register('role')}>
            <option value="">Select role</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="HOUSEKEEPING">Housekeeping</option>
          </Select>
          {getFieldError<EditStaffInput>({ fieldName: 'role', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<EditStaffInput>({ fieldName: 'role', formErrors: errors, backendError: error })}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Status</label>
          <Select {...register('status')}>
            <option value="">Select status</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="LOCKED">Locked</option>
            <option value="DISABLED">Disabled</option>
          </Select>
          {getFieldError<EditStaffInput>({ fieldName: 'status', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<EditStaffInput>({ fieldName: 'status', formErrors: errors, backendError: error })}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Shift</label>
          <Select {...register('shift')}>
            <option value="">Select shift</option>
            <option value="MORNING">Morning</option>
            <option value="AFTERNOON">Afternoon</option>
            <option value="NIGHT">Night</option>
          </Select>
          {getFieldError<EditStaffInput>({ fieldName: 'shift', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<EditStaffInput>({ fieldName: 'shift', formErrors: errors, backendError: error })}
            </p>
          )}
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
