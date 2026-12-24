import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input } from '#/components/Input'
import { getFieldError } from '#/lib/error-message'
import { useGuestForm } from '../hooks/use-guest-form'
import type { UpdateGuestInput, GuestResponse } from '@mansio/shared'

interface EditGuestModalProps {
  onClose: () => void
  onSubmit: (data: UpdateGuestInput) => Promise<void>
  defaultValues?: GuestResponse
  isPending?: boolean
  error?: unknown
}

export function EditGuestModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
}: EditGuestModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useGuestForm(defaultValues)

  return (
    <Modal title="Edit Guest" onClose={onClose}>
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
              error={getFieldError<UpdateGuestInput>({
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
              error={getFieldError<UpdateGuestInput>({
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
          error={getFieldError<UpdateGuestInput>({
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
          error={getFieldError<UpdateGuestInput>({
            fieldName: 'phone_number',
            formErrors: errors,
            backendError: error,
          })}
        />

        <Input
          label="Address"
          {...register('address')}
          placeholder="123 Main St"
          error={getFieldError<UpdateGuestInput>({
            fieldName: 'address',
            formErrors: errors,
            backendError: error,
          })}
        />

        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              label="City"
              {...register('city')}
              placeholder="Pristina"
              error={getFieldError<UpdateGuestInput>({
                fieldName: 'city',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
          <div className="flex-1">
            <Input
              label="Country"
              {...register('country')}
              placeholder="Kosovo"
              error={getFieldError<UpdateGuestInput>({
                fieldName: 'country',
                formErrors: errors,
                backendError: error,
              })}
            />
          </div>
        </div>

        <Input
          label="Passport Number"
          {...register('passport_number')}
          placeholder="AB123456"
          error={getFieldError<UpdateGuestInput>({
            fieldName: 'passport_number',
            formErrors: errors,
            backendError: error,
          })}
        />

        <Input
          label="Date of Birth"
          type="date"
          {...register('date_of_birth')}
          error={getFieldError<UpdateGuestInput>({
            fieldName: 'date_of_birth',
            formErrors: errors,
            backendError: error,
          })}
        />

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
