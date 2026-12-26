import { z } from "zod";
import {
  availabilityQuerySchema,
  createPaymentIntentSchema,
  createReservationGuestSchema,
  checkoutSchema,
  reservationIdParamSchema,
} from "./reservation.schema.ts";
import { ReservationService } from "./reservation.service.ts";

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type CreateReservationInput = z.infer<typeof createReservationGuestSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ReservationIdParam = z.infer<typeof reservationIdParamSchema>;

export type ReservationResponse = {
  id: number
  status: string
  check_in_date: Date
  check_out_date: Date
  adults: number
  children: number
  created_at: Date
  checked_in_at: Date | null
  checked_out_at: Date | null
  guest: {
    id: number
    phone_number: string | null
    user: { first_name: string; last_name: string; email: string }
  }
  room: {
    id: number
    room_number: string
    room_type: { name: string; base_price: unknown }
  }
  meal_plan: { id: number; name: string; price_per_night: unknown } | null
  invoice: {
    id: number
    status: string
    total: unknown
    items: { description: string; quantity: number; unit_price: unknown; total: unknown }[]
    payments: { amount: unknown; method: string; paid_at: Date; status: string }[]
  } | null
  orders: {
    id: number
    reservation_id: number
    service_id: number
    quantity: number
    unit_price: unknown
    notes: string | null
    status: string
    ordered_at: Date
    ordered_by_guest: boolean
    service: {
      id: number
      name: string
      description: string | null
      price: unknown
      category: { name: string } | null
    }
    invoice_item: {
      id: number
      description: string
      quantity: number
      unit_price: unknown
      total: unknown
    } | null
  }[]
  review: { id: number } | null
}

export type BookingTxParams = {
  guest: { id: number };
  availability: Awaited<ReturnType<typeof ReservationService.checkAvailability>>;
  children: number;
  mealPlan: { name: string; price_per_night: number | { toNumber(): number } } | null;
  mealPlanCost: number;
  childrenDiscount: number;
  prepaidAmount: number;
  paymentMethod: "CASH" | "CARD";
  stripe_payment_intent_id?: string;
  meal_plan_id?: number | null;
  check_in_date: Date;
  check_out_date: Date;
  adults: number;
  capturePayment: () => Promise<void>;
};