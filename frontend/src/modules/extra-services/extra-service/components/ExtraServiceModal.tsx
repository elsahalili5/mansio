import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useExtraServiceForm } from '../hooks/use-extra-service-form'
import type { CreateExtraServiceInput, ExtraServiceResponse, ServiceCategoryResponse } from '@mansio/shared'

interface ExtraServiceModalProps {
  onClose: () => void
  onSubmit: (data: CreateExtraServiceInput) => Promise<void>
  defaultValues?: Partial<ExtraServiceResponse>
  categories: ServiceCategoryResponse[]
  isPending?: boolean
  error?: unknown
  title?: string
}

export function ExtraServiceModal({
  onClose,
  onSubmit,
  defaultValues,
  categories,
  isPending,
  error,
  title = 'Add Service',
}: ExtraServiceModalProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useExtraServiceForm(defaultValues)

  const is24h = watch('is_available_24h')

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-md">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <div>
          <Input
            label="Name *"
            {...register('name')}
            error={getFieldError<CreateExtraServiceInput>({
              fieldName: 'name',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="e.g. Airport Transfer"
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <Textarea
            {...register('description')}
            rows={2}
            placeholder="Optional description"
          />
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <Input
              label="Price *"
              type="number"
              step="0.01"
              {...register('price', { valueAsNumber: true })}
              error={getFieldError<CreateExtraServiceInput>({
                fieldName: 'price',
                formErrors: errors,
                backendError: error,
              })}
              placeholder="0.00"
            />
          </div>
          <div className="flex-1">
            <label className={labelClass}>Category *</label>
            <Select
              {...register('category_id', { valueAsNumber: true })}
              error={!!getFieldError<CreateExtraServiceInput>({ fieldName: 'category_id', formErrors: errors, backendError: error })}
            >
              <option value="">Select...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            {getFieldError<CreateExtraServiceInput>({ fieldName: 'category_id', formErrors: errors, backendError: error }) && (
              <p className="text-red-500 text-xs mt-1">
                {getFieldError<CreateExtraServiceInput>({ fieldName: 'category_id', formErrors: errors, backendError: error })}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              {...register('is_available_24h')}
              id="is_available_24h"
              className="accent-mansio-gold"
            />
            <label htmlFor="is_available_24h" className="text-sm text-mansio-ink">
              24h Available
            </label>
          </div>
          <div className="flex items-center gap-2">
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

        {!is24h && (
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                label="Available From *"
                type="time"
                {...register('available_from')}
                error={getFieldError<CreateExtraServiceInput>({
                  fieldName: 'available_from',
                  formErrors: errors,
                  backendError: error,
                })}
              />
            </div>
            <div className="flex-1">
              <Input
                label="Available Until *"
                type="time"
                {...register('available_until')}
                error={getFieldError<CreateExtraServiceInput>({
                  fieldName: 'available_until',
                  formErrors: errors,
                  backendError: error,
                })}
              />
            </div>
          </div>
        )}

        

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
