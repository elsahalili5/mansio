import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { Select } from '#/components/Select'
import { getFieldError } from '#/lib/error-message'
import { useServiceOrderForm } from '../hooks/use-service-order-form'
import type { CreateServiceOrderInput, ExtraServiceResponse, ReservationResponse } from '@mansio/shared'

interface CreateServiceOrderModalProps {
  onClose: () => void
  onSubmit: (data: CreateServiceOrderInput) => Promise<void>
  services: ExtraServiceResponse[]
  reservations: ReservationResponse[]
  isPending?: boolean
  error?: unknown
}

const ACTIVE_STATUSES = ['CHECKED_IN']

export function CreateServiceOrderModal({
  onClose,
  onSubmit,
  services,
  reservations,
  isPending,
  error,
}: CreateServiceOrderModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useServiceOrderForm()

  const activeServices = services.filter((s) => s.is_active)
  const activeReservations = reservations.filter((r) => ACTIVE_STATUSES.includes(r.status))

  return (
    <Modal title="New Service Order" onClose={onClose} maxWidth="max-w-md">
      <form
        onSubmit={handleSubmit(async (values) => await onSubmit(values))}
        className="flex flex-col gap-4"
      >
        <div>
          <label className={labelClass}>Service *</label>
          <Select
            {...register('service_id', { valueAsNumber: true })}
            error={!!getFieldError<CreateServiceOrderInput>({ fieldName: 'service_id', formErrors: errors, backendError: error })}
          >
            <option value="">Select service...</option>
            {activeServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — €{Number(s.price).toFixed(2)}{' '}
                {s.is_available_24h ? '(24h)' : s.available_from && s.available_until ? `(${s.available_from}–${s.available_until})` : ''}
              </option>
            ))}
          </Select>
          {getFieldError<CreateServiceOrderInput>({ fieldName: 'service_id', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<CreateServiceOrderInput>({ fieldName: 'service_id', formErrors: errors, backendError: error })}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>Reservation *</label>
          <Select
            {...register('reservation_id', { valueAsNumber: true })}
            error={!!getFieldError<CreateServiceOrderInput>({ fieldName: 'reservation_id', formErrors: errors, backendError: error })}
          >
            <option value="">Select reservation...</option>
            {activeReservations.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.id} — {r.guest.user.first_name} {r.guest.user.last_name} (Room {r.room.room_number})
              </option>
            ))}
          </Select>
          {getFieldError<CreateServiceOrderInput>({ fieldName: 'reservation_id', formErrors: errors, backendError: error }) && (
            <p className="text-xs text-red-500 mt-1">
              {getFieldError<CreateServiceOrderInput>({ fieldName: 'reservation_id', formErrors: errors, backendError: error })}
            </p>
          )}
        </div>

        <div>
          <Input
            label="Quantity *"
            type="number"
            min={1}
            {...register('quantity', { valueAsNumber: true })}
            error={getFieldError<CreateServiceOrderInput>({
              fieldName: 'quantity',
              formErrors: errors,
              backendError: error,
            })}
          />
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <Textarea
            {...register('notes')}
            rows={2}
            placeholder="Optional notes..."
          />
        </div>

       

        <div className="flex justify-end gap-3 mt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving...' : 'Create Order'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
