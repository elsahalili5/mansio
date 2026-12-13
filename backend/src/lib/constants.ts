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

export const roomSelect = {
  id: true,
  room_number: true,
  floor: true,
  status: true,
  room_type: {
    select: {
      id: true,
      name: true,
      base_price: true,
      max_occupancy: true,
    },
  },
} satisfies Prisma.RoomSelect;
