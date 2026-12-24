import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { getFieldError } from '#/lib/error-message'
import { useServiceCategoryForm } from '../hooks/use-service-category-form'
import type { CreateServiceCategoryInput, ServiceCategoryResponse } from '@mansio/shared'

interface ServiceCategoryModalProps {
  onClose: () => void
  onSubmit: (data: CreateServiceCategoryInput) => Promise<void>
  defaultValues?: Partial<ServiceCategoryResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function ServiceCategoryModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Category',
}: ServiceCategoryModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useServiceCategoryForm(defaultValues)

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-sm">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <div>
          <Input
            label="Name *"
            {...register('name')}
            error={getFieldError<CreateServiceCategoryInput>({
              fieldName: 'name',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="e.g. Spa & Wellness"
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <Textarea
            {...register('description')}
            rows={3}
            placeholder="Optional description"
          />
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <Input
              label="Sort Order"
              type="number"
              {...register('sort_order', { valueAsNumber: true })}
              placeholder="0"
            />
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              {...register('is_active')}
              id="is_active"
              className="accent-mansio-gold"
            />
            <label htmlFor="is_active" className="text-sm text-mansio-ink">
              Active
            </label>
          </div>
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
