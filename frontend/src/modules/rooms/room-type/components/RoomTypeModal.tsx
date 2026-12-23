import { X, ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '#/components/Modal'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { getFieldError } from '#/lib/error-message'
import { useAmenities } from '#/modules/rooms/amenity/hooks/use-amenities'
import { useBeds } from '#/modules/rooms/bed/hooks/use-beds'
import { useRoomTypeForm } from '../hooks/use-room-type-form'
import type { CreateRoomTypeInput, RoomTypeResponse } from '@mansio/shared'

type ImageEntry = { url: string; is_primary: boolean; alt_text: string }

interface Props {
  onClose: () => void
  onSubmit: (data: CreateRoomTypeInput) => Promise<void>
  defaultValues?: Partial<RoomTypeResponse>
  isPending?: boolean
  error?: unknown
  title?: string
}

export function RoomTypeModal({
  onClose,
  onSubmit,
  defaultValues,
  isPending,
  error,
  title = 'Add Room Type',
}: Props) {
  const { data: amenities } = useAmenities()
  const { data: beds } = useBeds()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useRoomTypeForm(defaultValues)

  const [selAmenities, setSelAmenities] = useState<number[]>(
    defaultValues?.amenities?.map((a) => a.amenity.id) ?? [],
  )
  const [bedQty, setBedQty] = useState<Record<number, number>>(
    Object.fromEntries(
      defaultValues?.beds?.map((b) => [b.bed.id, b.quantity]) ?? [],
    ),
  )
  const [images, setImages] = useState<ImageEntry[]>(
    defaultValues?.images?.map((img) => ({
      url: img.url,
      is_primary: img.is_primary,
      alt_text: img.alt_text ?? '',
    })) ?? [],
  )
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({})

  const toggleAmenity = (id: number) =>
    setSelAmenities((p) =>
      p.includes(id) ? p.filter((a) => a !== id) : [...p, id],
    )

  const updateImage = (i: number, patch: Partial<ImageEntry>) =>
    setImages((p) =>
      p.map((img, idx) => (idx === i ? { ...img, ...patch } : img)),
    )

  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => {
          const errs: Record<number, string> = {}
          images.forEach((img, i) => {
            if (img.url.trim()) {
              try { new URL(img.url) } catch { errs[i] = 'Invalid image URL' }
            }
          })
          if (Object.keys(errs).length > 0) { setImageErrors(errs); return }
          setImageErrors({})
          await onSubmit({
            ...values,
            amenities: selAmenities.length > 0 ? selAmenities : undefined,
            beds: Object.entries(bedQty)
              .filter(([, q]) => q > 0)
              .map(([id, quantity]) => ({ bed_id: Number(id), quantity })),
            images: images.filter((img) => img.url.trim()),
          })
        })}
        className="flex flex-col gap-4"
      >
        <Input
          label="Name *"
          {...register('name')}
          error={getFieldError<CreateRoomTypeInput>({
            fieldName: 'name',
            formErrors: errors,
            backendError: error,
          })}
          placeholder="e.g. Deluxe Suite"
        />

        <div>
          <label className={labelClass}>Description</label>
          <Textarea
            {...register('description')}
            rows={3}
            placeholder="Room description..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Base Price (€) *"
            type="number"
            step="0.01"
            {...register('base_price', { valueAsNumber: true })}
            error={getFieldError<CreateRoomTypeInput>({
              fieldName: 'base_price',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="0.00"
          />
          <Input
            label="Max Occupancy *"
            type="number"
            {...register('max_occupancy', { valueAsNumber: true })}
            error={getFieldError<CreateRoomTypeInput>({
              fieldName: 'max_occupancy',
              formErrors: errors,
              backendError: error,
            })}
            placeholder="2"
          />
        </div>

        <Input
          label="Size (m²)"
          type="number"
          {...register('size_m2', {
            setValueAs: (v) => (v === '' ? undefined : Number(v)),
          })}
          placeholder="35"
        />

        {amenities && amenities.length > 0 && (
          <div>
            <label className={labelClass}>Amenities</label>
            <div className="border border-mansio-ink/10 rounded p-3 flex flex-wrap gap-2 max-h-36 overflow-y-auto">
              {amenities.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleAmenity(a.id)}
                  className={`px-3 py-1 rounded-full text-xs border border-mansio-ink/10 transition-colors ${selAmenities.includes(a.id) ? 'bg-mansio-espresso text-mansio-cream' : 'bg-mansio-cream text-mansio-mocha'}`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {beds && beds.length > 0 && (
          <div>
            <label className={labelClass}>Beds</label>
            <div className="border border-mansio-ink/10 rounded p-3 flex flex-col gap-2">
              {beds.map((b) => (
                <div key={b.id} className="flex items-center justify-between">
                  <span className="text-sm text-mansio-ink">
                    {b.name}{' '}
                    <span className="text-xs text-mansio-mocha">
                      ({b.capacity}p)
                    </span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    defaultValue={bedQty[b.id] ?? 0}
                    onChange={(e) =>
                      setBedQty((p) => ({
                        ...p,
                        [b.id]: Number(e.target.value),
                      }))
                    }
                    className="w-16 border border-mansio-ink/10 rounded px-2 py-1 text-sm text-center focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className={labelClass}>Images</label>
            <button
              type="button"
              onClick={() =>
                setImages((p) => [
                  ...p,
                  { url: '', is_primary: p.length === 0, alt_text: '' },
                ])
              }
              className="flex items-center gap-1 text-xs text-mansio-mocha hover:opacity-70 transition-opacity"
            >
              <ImagePlus size={13} /> Add
            </button>
          </div>
          {images.length === 0 && (
            <p className="text-xs text-mansio-mocha py-1">No images added.</p>
          )}
          {images.map((img, i) => (
            <div
              key={i}
              className="border border-mansio-ink/10 rounded p-3 flex flex-col gap-2 mb-2"
            >
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    value={img.url}
                    onChange={(e) => {
                      updateImage(i, { url: e.target.value })
                      setImageErrors((p) => { const n = { ...p }; delete n[i]; return n })
                    }}
                    error={imageErrors[i]}
                    placeholder="https://..."
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setImages((p) => p.filter((_, idx) => idx !== i))
                  }
                  className="text-red-400 hover:opacity-60 shrink-0 mt-1"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex gap-4">
                <Input
                  value={img.alt_text}
                  onChange={(e) => updateImage(i, { alt_text: e.target.value })}
                  className="flex-1"
                  placeholder="Alt text"
                />
                <label className="flex items-center gap-1.5 text-xs text-mansio-mocha shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={img.is_primary}
                    onChange={() =>
                      setImages((p) =>
                        p.map((im, idx) => ({ ...im, is_primary: idx === i })),
                      )
                    }
                  />{' '}
                  Primary
                </label>
              </div>
            </div>
          ))}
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