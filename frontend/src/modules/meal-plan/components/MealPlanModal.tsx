import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { getFieldError } from '#/lib/error-message'
import { useMealPlanForm } from '../hooks/use-meal-plan-form'
import type { CreateMealPlanInput, MealPlanResponse } from '@mansio/shared'

interface MealPlanModalProps {
  onClose: () => void
  onSubmit: (data: CreateMealPlanInput) => Promise<void>
  defaultValues?: Partial<MealPlanResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function MealPlanModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Meal Plan',
}: MealPlanModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useMealPlanForm(defaultValues)

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit(async (values) => await onSubmit(values))} className="flex flex-col gap-4">
        <div>
          <Input
            label="Name *"
            {...register('name')}
            error={getFieldError<CreateMealPlanInput>({
              fieldName: 'name',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="e.g. Full Board"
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

        <div>
          <Input
            label="Price per Night (€) *"
            type="number"
            step="0.01"
            {...register('price_per_night', { valueAsNumber: true })}
            error={getFieldError<CreateMealPlanInput>({
              fieldName: 'price_per_night',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="0.00"
          />
        </div>

        <div className="flex items-center gap-2">
          <input type="checkbox" {...register('is_active')} id="is_active" className="accent-mansio-gold" />
          <label htmlFor="is_active" className="text-sm text-mansio-ink">Active</label>
        </div>

        

        <div className="flex justify-end gap-3 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</Button>
        </div>
      </form>
    </Modal>
  )
}
