import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input } from '#/components/Input'
import { getFieldError } from '#/lib/error-message'
import { useBedForm } from '../hooks/use-bed-form'
import type { CreateBedInput, BedResponse } from '@mansio/shared'

interface BedModalProps {
  onClose: () => void
  onSubmit: (data: CreateBedInput) => Promise<void>
  defaultValues?: Partial<BedResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function BedModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Bed',
}: BedModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useBedForm(defaultValues)

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-sm">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <Input
          label="Name *"
          {...register('name')}
          error={getFieldError<CreateBedInput>({
            fieldName: 'name',
            formErrors: errors,
            backendError: error,
          })}
          placeholder="e.g. King Bed"
        />

        <div>
          <Input
            label="Capacity *"
            type="number"
            min={1}
            {...register('capacity', { valueAsNumber: true })}
            error={getFieldError<CreateBedInput>({
              fieldName: 'capacity',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="2"
          />
          <p className="text-xs mt-1 text-mansio-mocha">
            Number of persons this bed fits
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