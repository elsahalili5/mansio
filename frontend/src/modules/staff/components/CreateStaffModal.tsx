import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useCreateStaffForm } from '../hooks/use-create-staff-form'
import type { CreateStaffInput } from '@mansio/shared'

interface CreateStaffModalProps {
  onClose: () => void
  onSubmit: (data: CreateStaffInput) => Promise<void>
  isPending?: boolean
  error?: unknown
}

export function CreateStaffModal({
  onClose,
  onSubmit,
  isPending,
  error,
}: CreateStaffModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useCreateStaffForm()

  return (
    <Modal title="Add Staff" onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              label="First Name *"
              {...register('first_name')}
              placeholder="John"
              error={getFieldError<CreateStaffInput>({
                fieldName: 'first_name',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
          <div className="flex-1">
            <Input
              label="Last Name *"
              {...register('last_name')}
              placeholder="Doe"
              error={getFieldError<CreateStaffInput>({
                fieldName: 'last_name',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
        </div>

        <Input
          label="Email *"
          {...register('email')}
          type="email"
          placeholder="john@example.com"
          error={getFieldError<CreateStaffInput>({
            fieldName: 'email',
            formErrors: errors,
            backendError: error,
          })}
        />

        <Input
          label="Password *"
          {...register('password')}
          type="password"
          placeholder="Min. 8 characters"
          error={getFieldError<CreateStaffInput>({
            fieldName: 'password',
            formErrors: errors,
            backendError: error,
          })}
        />

        <div>
          <label className={labelClass}>Role *</label>
          <Select {...register('role')}>
            <option value="">Select role</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="HOUSEKEEPING">Housekeeping</option>
          </Select>
          {getFieldError<CreateStaffInput>({ fieldName: 'role', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<CreateStaffInput>({ fieldName: 'role', formErrors: errors, backendError: error })}
            </p>
          )}
        </div>

        <Input
          label="Phone Number"
          {...register('phone_number')}
          type="tel"
          placeholder="+383 44 000 000"
          error={getFieldError<CreateStaffInput>({
            fieldName: 'phone_number',
            formErrors: errors,
            backendError: error,
          })}
        />

        <div>
          <label className={labelClass}>Shift</label>
          <Select {...register('shift')}>
            <option value="">Select shift</option>
            <option value="MORNING">Morning</option>
            <option value="AFTERNOON">Afternoon</option>
            <option value="NIGHT">Night</option>
          </Select>
          {getFieldError<CreateStaffInput>({ fieldName: 'shift', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<CreateStaffInput>({ fieldName: 'shift', formErrors: errors, backendError: error })}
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
