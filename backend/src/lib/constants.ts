import type { Prisma } from "@generated/prisma/client.ts";

export const safeUserSelect = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
  status: true,
  email_confirmed: true,
  user_roles: { include: { role: true } },
} satisfies Prisma.UserSelect;

export const authUserInclude = {
  user_roles: { include: { role: true } },
  guest_profile: true,
  staff_profile: true,
} satisfies Prisma.UserInclude;
