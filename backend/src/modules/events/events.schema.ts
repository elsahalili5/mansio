import { z } from "zod";
import { PaymentMethod, RoomStatus } from "@generated/prisma/enums.ts";

const reservationData = z.object({
  reservation_id: z.number(),
  room_number: z.string(),
  check_in_date: z.iso.datetime(),
  check_out_date: z.iso.datetime(),
});

const paymentData = z.object({
  reservation_id: z.number(),
  amount: z.number(),
  method: z.enum(PaymentMethod),
});

// No guest names or emails: every consumer of the topic can read these.
export const hotelEventInputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("reservation.created"), data: reservationData }),
  z.object({ type: z.literal("reservation.cancelled"), data: reservationData }),
  z.object({ type: z.literal("reservation.checked_in"), data: reservationData }),
  z.object({ type: z.literal("reservation.checked_out"), data: reservationData }),
  z.object({ type: z.literal("reservation.no_show"), data: reservationData }),
  z.object({ type: z.literal("payment.completed"), data: paymentData }),
  z.object({ type: z.literal("payment.refunded"), data: paymentData }),
  z.object({
    type: z.literal("room.status_changed"),
    data: z.object({
      room_id: z.number(),
      room_number: z.string(),
      status: z.enum(RoomStatus),
    }),
  }),
]);

export const hotelEventSchema = z.intersection(
  z.object({ id: z.uuid(), occurred_at: z.iso.datetime() }),
  hotelEventInputSchema,
);
