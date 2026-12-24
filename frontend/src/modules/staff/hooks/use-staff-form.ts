import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { updateStaffSchema } from '@mansio/shared/staff'
import type { StaffResponse } from '@mansio/shared'

const optionalStr = (min = 0, msg?: string) =>
  z.union([z.string().trim().min(min, msg ?? ''), z.literal('')]).optional()

const optionalEnum = <T extends [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]).optional()

export const editStaffSchema = z.object({
  first_name: optionalStr(),
  last_name: optionalStr(),
  email: z.union([z.string().trim().check(z.email('Please enter a valid email')), z.literal('')]).optional(),
  password: z.union([z.string().min(8, 'Password must be at least 8 characters'), z.literal('')]).optional(),
  role: optionalEnum(['ADMIN', 'MANAGER', 'RECEPTIONIST', 'HOUSEKEEPING']),
  status: optionalEnum(['PENDING', 'ACTIVE', 'LOCKED', 'DISABLED']),
  phone_number: updateStaffSchema.shape.phone_number,
  shift: optionalEnum(['MORNING', 'AFTERNOON', 'NIGHT']),
})

export type EditStaffInput = z.infer<typeof editStaffSchema>

export function useStaffForm(defaultValues?: StaffResponse) {
  return useForm<EditStaffInput>({
    defaultValues: defaultValues
      ? {
          first_name: defaultValues.user.first_name,
          last_name: defaultValues.user.last_name,
          email: defaultValues.user.email,
          status: defaultValues.user.status as EditStaffInput['status'],
          phone_number: defaultValues.phone_number ?? undefined,
          shift: defaultValues.shift as EditStaffInput['shift'],
        }
      : undefined,
    resolver: zodResolver(editStaffSchema),
  })
}
