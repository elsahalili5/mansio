import type {
  BedDefaultArgs,
  RoomDefaultArgs,
  ServiceOrdersDefaultArgs,
  UserDefaultArgs,
} from "@generated/prisma/models";

export const safeUserSelect: UserDefaultArgs["select"] = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
  status: true,
  email_confirmed: true,
  user_roles: true,
};

export const roomSelect: RoomDefaultArgs["select"] = {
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
};

export const bedSelect: BedDefaultArgs["select"] = {
  id: true,
  name: true,
  capacity: true,
};

export const serviceOrderSelect: ServiceOrdersDefaultArgs["select"] = {
  id: true,
  reservation_id: true,
  service_id: true,
  quantity: true,
  unit_price: true,
  notes: true,
  status: true,
  ordered_at: true,
  ordered_by_guest: true,

  service: {
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      category: {
        select: {
          name: true,
        },
      },
    },
  },

  invoice_item: {
    select: {
      id: true,
      description: true,
      quantity: true,
      unit_price: true,
      total: true,
    },
  },
};

export const reservationSelect = {
  id: true,
  check_in_date: true,
  check_out_date: true,
  status: true,
  adults: true,
  children: true,
  created_at: true,
  checked_in_at: true,
  checked_out_at: true,

  guest: {
    select: {
      id: true,
      phone_number: true,
      user: {
        select: {
          first_name: true,
          last_name: true,
          email: true,
        },
      },
    },
  },

  room: {
    select: {
      id: true,
      room_number: true,
      room_type: {
        select: {
          name: true,
          base_price: true,
        },
      },
    },
  },

  meal_plan: {
    select: {
      id: true,
      name: true,
      price_per_night: true,
    },
  },

  invoice: {
    select: {
      id: true,
      status: true,
      total: true,
      items: {
        select: {
          description: true,
          total: true,
          quantity: true,
          unit_price: true,
        },
      },
      payments: {
        select: {
          amount: true,
          method: true,
          paid_at: true,
          status: true,
        },
      },
    },
  },

  orders: {
    select: serviceOrderSelect,
  },

  review: {
    select: { id: true },
  },
};

export const reviewInclude = {
  guest: {
    select: {
      id: true,
      user: {
        select: { first_name: true, last_name: true, email: true },
      },
    },
  },
  reservation: {
    select: {
      id: true,
      room: { select: { room_number: true } },
    },
  },
};
