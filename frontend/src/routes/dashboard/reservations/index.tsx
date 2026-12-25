import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '#/lib/route-guard'
import { ROLES } from '@mansio/shared'

export const Route = createFileRoute('/dashboard/reservations/')({
  beforeLoad: ({ context }) => {
    requireRole(context.auth, {
      role: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
      redirectTo: '/dashboard',
    })
  },
})
