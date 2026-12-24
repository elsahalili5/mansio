import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { Button } from '#/components/Button'
import { Input, labelClass } from '#/components/Input'
import { Select } from '#/components/Select'
import { Modal } from '#/components/Modal'
import { ROLES, updateUserSchema } from '@mansio/shared'
import { getFieldError } from '#/lib/error-message'
import type { UpdateUserInput, UserResponse, RoleType } from '@mansio/shared'

const editSchema = updateUserSchema.extend({
  role: z
    .enum([
      ROLES.ADMIN,
      ROLES.MANAGER,
      ROLES.RECEPTIONIST,
      ROLES.HOUSEKEEPING,
      ROLES.GUEST,
    ])
    .optional(),
})

const STAFF_EDIT_ROLES = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.RECEPTIONIST,
  ROLES.HOUSEKEEPING,
] as RoleType[]

type UserEditPayload = UpdateUserInput & { role?: RoleType }

export type { UserEditPayload }

interface UserModalProps {
  onClose: () => void
  onEdit: (data: UserEditPayload) => Promise<void>
  defaultValues: UserResponse
  isPending?: boolean
  error?: unknown
}

export function UserModal({
  onClose,
  onEdit,
  defaultValues,
  isPending,
  error,
}: UserModalProps) {
  const userRole = defaultValues.user_roles?.[0]?.role?.name
  const isStaff =
    !!defaultValues.staff_profile || (!!userRole && userRole !== ROLES.GUEST)
  const { hasRole } = useAuth()
  const isAdmin = hasRole(ROLES.ADMIN)
  const editableRoles = isAdmin
    ? STAFF_EDIT_ROLES
    : STAFF_EDIT_ROLES.filter((r) => r !== ROLES.ADMIN)

  const { register, handleSubmit, formState } = useForm<UserEditPayload>({
    resolver: zodResolver(editSchema) as any,
    defaultValues: {
      first_name: defaultValues.first_name,
      last_name: defaultValues.last_name,
      email: defaultValues.email,
      status: defaultValues.status as UserEditPayload['status'],
      role: (defaultValues.user_roles?.[0]?.role?.name ??
        undefined) as UserEditPayload['role'],
    },
  })

  async function handleValid(values: UserEditPayload) {
    const payload: UserEditPayload = {}
    if (values.first_name) payload.first_name = values.first_name
    if (values.last_name) payload.last_name = values.last_name
    if (values.email) payload.email = values.email
    if (values.password) payload.password = values.password
    if (values.status) payload.status = values.status
    if (isStaff && values.role) payload.role = values.role
    return onEdit(payload)
  }

  return (
    <Modal title="Edit User" onClose={onClose}>
      <form
        onSubmit={handleSubmit(handleValid as any)}
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="First Name"
            {...register('first_name')}
            error={getFieldError<UserEditPayload>({
              fieldName: 'first_name',
              formErrors: formState.errors,
              backendError: error,
            })}
          />
          <Input
            label="Last Name"
            {...register('last_name')}
            error={getFieldError<UserEditPayload>({
              fieldName: 'last_name',
              formErrors: formState.errors,
              backendError: error,
            })}
          />
        </div>

        <Input
          label="Email"
          type="email"
          {...register('email')}
          error={getFieldError<UserEditPayload>({
            fieldName: 'email',
            formErrors: formState.errors,
            backendError: error,
          })}
        />

        <div>
          <label className={labelClass}>Status</label>
          <Select {...register('status')}>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="LOCKED">Locked</option>
            <option value="DISABLED">Disabled</option>
          </Select>
        </div>

        <div>
          <label className={labelClass}>Role</label>
          {isStaff ? (
            <Select {...register('role')} disabled={userRole === ROLES.ADMIN}>
              {editableRoles.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          ) : (
            <span className="text-sm text-mansio-mocha">Guest</span>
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
