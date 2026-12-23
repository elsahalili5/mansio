import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input } from '#/components/Input'
import { getFieldError } from '#/lib/error-message'
import { useAmenityForm } from '../hooks/use-amenity-form'
import type { CreateAmenityInput, AmenityResponse } from '@mansio/shared'

interface AmenityModalProps {
  onClose: () => void
  onSubmit: (data: CreateAmenityInput) => Promise<void>
  defaultValues?: Partial<AmenityResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function AmenityModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Amenity',
}: AmenityModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAmenityForm(defaultValues)

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-sm">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <Input
          label="Name *"
          {...register('name')}
          error={getFieldError<CreateAmenityInput>({
            fieldName: 'name',
            formErrors: errors,
            backendError: error,
          })}
          placeholder="e.g. Free WiFi"
        />

        <div>
          <Input
            label="Icon"
            {...register('icon')}
            placeholder="e.g. Wifi, Wind, Tv"
          />
          <p className="text-xs mt-1 text-mansio-mocha">
            Lucide icon name (PascalCase)
          </p>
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