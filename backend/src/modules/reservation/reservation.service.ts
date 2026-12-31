import { prisma } from "@lib/prisma.ts";
import type {
  AvailabilityQuery,
  CreatePaymentIntentInput,
  CreateReservationInput,
  CheckoutInput,
  BookingTxParams,
} from "./reservation.types.ts";
import { InvoiceService } from "@modules/invoice/invoice.service.ts";
import { PaymentService } from "@modules/payment/payment.service.ts";
import { EventsService } from "@modules/events/events.service.ts";
import { getRoomStatusEvent } from "@modules/events/utils/get-room-status-event.ts";
import { reservationSelect } from "@lib/constants.ts";
import {
  PaymentMethod,
  ReservationStatus,
  InvoiceStatus,
  PaymentStatus,
  RoomStatus,
} from "@generated/prisma/enums.ts";
import { stripe } from "@lib/stripe.ts";
import { Prisma } from "@generated/prisma/client.ts";

const CHILD_DISCOUNT_RATE = 0.1;
const CURRENCY = "eur";
const UNIQUE_CONSTRAINT_ERROR = "P2002";
const BOOKING_TX_TIMEOUT_MS = 20_000;

const ERRORS = {
  ROOM_TYPE_NOT_FOUND: { status: 404, message: "Room type not found" },
  GUEST_PROFILE_NOT_FOUND: {
    status: 403,
    message: "User does not have a guest profile",
  },
  GUEST_PROFILE_INCOMPLETE: {
    status: 403,
    message:
      "Guest profile is incomplete. Please fill in phone number, passport number, and date of birth.",
  },
  NO_ROOMS_AVAILABLE: {
    status: 409,
    message: "No rooms available for the selected dates",
  },
  CAPACITY_EXCEEDED: {
    status: 400,
    message: "Number of guests exceeds room capacity",
  },
  MEAL_PLAN_NOT_FOUND: {
    status: 404,
    message: "Meal plan not found or inactive",
  },
  RESERVATION_NOT_FOUND: { status: 404, message: "Reservation not found" },
  NOT_CONFIRMED: {
    status: 400,
    message: "Reservation must be CONFIRMED to check in",
  },
  ALREADY_CHECKED_IN: {
    status: 400,
    message: "Reservation is already checked in",
  },
  ALREADY_CHECKED_OUT: {
    status: 400,
    message: "Reservation is already checked out",
  },
  NOT_CHECKED_IN: {
    status: 400,
    message: "Reservation must be CHECKED_IN to check out",
  },
  INVOICE_NOT_FOUND: {
    status: 404,
    message: "Invoice not found for this reservation",
  },
  CANNOT_NO_SHOW: {
    status: 400,
    message: "Only CONFIRMED reservations can be marked as no-show",
  },
  PAYMENT_NOT_OWNED: {
    status: 403,
    message: "Payment does not belong to this guest",
  },
  PAYMENT_AMOUNT_MISMATCH: {
    status: 400,
    message: "Payment does not match the reservation total",
  },
  PAYMENT_ALREADY_USED: {
    status: 409,
    message: "Payment has already been used for a reservation",
  },
};

// funksione ndihmese

const calcNights = (checkIn: Date, checkOut: Date) =>
  Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

const calcChildrenDiscount = (roomCost: number, children: number) => {
  if (children === 0) return 0;
  const rate = Math.min(children * CHILD_DISCOUNT_RATE, 0.5);
  return Math.round(roomCost * rate * 100) / 100;
};

const toCents = (amount: number) => Math.round(amount * 100);

const resolveGuest = async (userId: number, requireComplete = false) => {
  const guest = await prisma.guest.findUnique({ where: { user_id: userId } });
  if (!guest) throw ERRORS.GUEST_PROFILE_NOT_FOUND;
  if (
    requireComplete &&
    (!guest.phone_number || !guest.passport_number || !guest.date_of_birth)
  )
    throw ERRORS.GUEST_PROFILE_INCOMPLETE;
  return guest;
};

// guest duhet me pas profil komplet

const resolveMealPlan = async (
  meal_plan_id: number | null | undefined,
  nights: number,
) => {
  if (!meal_plan_id) return { cost: 0, mealPlan: null };
  const mealPlan = await prisma.mealPlan.findFirst({
    where: { id: meal_plan_id, is_active: true },
  });
  if (!mealPlan) throw ERRORS.MEAL_PLAN_NOT_FOUND;
  return { cost: Number(mealPlan.price_per_night) * nights, mealPlan };
};

const findAvailableRoom = async (
  db: Prisma.TransactionClient,
  { room_type_id, check_in_date, check_out_date }: AvailabilityQuery,
) => {
  const occupied = await db.reservation.findMany({
    where: {
      room: { room_type_id },
      status: {
        notIn: [ReservationStatus.CANCELLED, ReservationStatus.NO_SHOW],
      },
      check_in_date: { lt: check_out_date },
      check_out_date: { gt: check_in_date },
    },
    select: { room_id: true },
  });

  return db.room.findFirst({
    where: {
      room_type_id,
      id: { notIn: occupied.map((r) => r.room_id) },
    },
  });
};

// The card is only on hold until the booking is saved, so a failed booking gives the money back.
const releasePayment = async (intentId: string, isCaptured: boolean) => {
  try {
    if (isCaptured) await stripe.refunds.create({ payment_intent: intentId });
    else await stripe.paymentIntents.cancel(intentId);
  } catch (error) {
    console.error(`Failed to release payment ${intentId}`, error);
  }
};

const getEventData = (reservation: {
  id: number;
  check_in_date: Date;
  check_out_date: Date;
  room: { room_number: string };
}) => ({
  reservation_id: reservation.id,
  room_number: reservation.room.room_number,
  check_in_date: reservation.check_in_date.toISOString(),
  check_out_date: reservation.check_out_date.toISOString(),
});

const runBookingTransaction = async ({
  guest,
  availability,
  children,
  mealPlan,
  mealPlanCost,
  childrenDiscount,
  prepaidAmount,
  paymentMethod,
  stripe_payment_intent_id,
  meal_plan_id,
  check_in_date,
  check_out_date,
  adults,
  capturePayment,
}: BookingTxParams) => {
  const { nights, base_price, total_price: roomCost } = availability;

  const booking = await prisma.$transaction(async (tx) => {
    // Bookings of one room type go one at a time, so two guests can't get the same room.
    const { room_type_id } = availability;
    await tx.$queryRaw`SELECT id FROM RoomType WHERE id = ${room_type_id} FOR UPDATE`;
    const room = await findAvailableRoom(tx, {
      room_type_id,
      check_in_date,
      check_out_date,
    });
    if (!room) throw ERRORS.NO_ROOMS_AVAILABLE;

    const reservation = await tx.reservation.create({
      data: {
        guest_id: guest.id,
        room_id: room.id,
        meal_plan_id: meal_plan_id ?? null,
        status: ReservationStatus.CONFIRMED,
        check_in_date,
        check_out_date,
        adults,
        children,
      },
    });

    const invoice = await InvoiceService.createInvoiceInTx({
      tx,
      reservation_id: reservation.id,
      nights,
      base_price,
      roomCost,
      mealPlan: mealPlan
        ? {
            name: mealPlan.name,
            price_per_night: Number(mealPlan.price_per_night),
          }
        : null,
      mealPlanCost,
      children,
      childrenDiscount,
    });

    await PaymentService.createPaymentInTx({
      tx,
      invoice_id: invoice.id,
      amount: prepaidAmount,
      method: paymentMethod as PaymentMethod,
      stripe_payment_intent_id,
    });

    const savedReservation = await tx.reservation.findUnique({
      where: { id: reservation.id },
      select: reservationSelect,
    });

    // Last step: if the charge fails, the booking rolls back.
    await capturePayment();
    return savedReservation;
  }, { timeout: BOOKING_TX_TIMEOUT_MS });

  if (booking) {
    EventsService.publish(
      { type: "reservation.created", data: getEventData(booking) },
      {
        type: "payment.completed",
        data: { reservation_id: booking.id, amount: prepaidAmount, method: paymentMethod },
      },
    );
  }
  return booking;
};

export const ReservationService = {
  checkAvailability: async ({
    room_type_id,
    check_in_date,
    check_out_date,
  }: AvailabilityQuery) => {
    const roomType = await prisma.roomType.findUnique({
      where: { id: room_type_id },
    });
    if (!roomType) throw ERRORS.ROOM_TYPE_NOT_FOUND;

    const availableRoom = await findAvailableRoom(prisma, {
      room_type_id,
      check_in_date,
      check_out_date,
    });

    const nights = calcNights(check_in_date, check_out_date);

    return {
      available: Boolean(availableRoom),
      room_id: availableRoom?.id,
      room_type_id,
      check_in_date,
      check_out_date,
      nights,
      base_price: Number(roomType.base_price),
      total_price: Number(roomType.base_price) * nights,
      max_occupancy: roomType.max_occupancy,
    };
  },

  createPaymentIntent: async (
    input: CreatePaymentIntentInput,
    userId: number,
  ) => {
    const guest = await resolveGuest(userId, true);

    const availability = await ReservationService.checkAvailability(input);
    if (!availability.available || !availability.room_id)
      throw ERRORS.NO_ROOMS_AVAILABLE;
    if (input.adults + input.children > availability.max_occupancy)
      throw ERRORS.CAPACITY_EXCEEDED;

    const { cost: mealPlanCost } = await resolveMealPlan(
      input.meal_plan_id,
      availability.nights,
    );
    const childrenDiscount = calcChildrenDiscount(
      availability.total_price,
      input.children,
    );
    const total = availability.total_price + mealPlanCost - childrenDiscount;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: toCents(total),
      currency: CURRENCY,
      capture_method: "manual",
      metadata: {
        userId: String(userId),
        guestId: String(guest.id),
      },
    });

    return { clientSecret: paymentIntent.client_secret! };
  },

  createReservationAsGuest: async (
    input: CreateReservationInput,
    userId: number,
  ) => {
    const intent = await stripe.paymentIntents.retrieve(
      input.payment_intent_id,
    );
    const guest = await resolveGuest(userId, true);
    if (intent.metadata.guestId !== String(guest.id))
      throw ERRORS.PAYMENT_NOT_OWNED;

    const usedPayment = await prisma.payment.findUnique({
      where: { stripe_payment_intent_id: intent.id },
    });
    if (usedPayment) throw ERRORS.PAYMENT_ALREADY_USED;

    if (intent.status !== "requires_capture")
      throw { status: 402, message: "Payment has not been completed" };

    let isCaptured = false;
    try {
      const availability = await ReservationService.checkAvailability(input);
      if (!availability.available || !availability.room_id)
        throw ERRORS.NO_ROOMS_AVAILABLE;
      if (input.adults + input.children > availability.max_occupancy)
        throw ERRORS.CAPACITY_EXCEEDED;

      const { cost: mealPlanCost, mealPlan } = await resolveMealPlan(
        input.meal_plan_id,
        availability.nights,
      );
      const childrenDiscount = calcChildrenDiscount(
        availability.total_price,
        input.children,
      );

      const prepaidAmount =
        availability.total_price + mealPlanCost - childrenDiscount;
      if (
        intent.currency !== CURRENCY ||
        intent.amount !== toCents(prepaidAmount)
      )
        throw ERRORS.PAYMENT_AMOUNT_MISMATCH;

      return await runBookingTransaction({
        guest,
        availability,
        children: input.children,
        mealPlan,
        mealPlanCost,
        childrenDiscount,
        prepaidAmount,
        paymentMethod: "CARD",
        stripe_payment_intent_id: input.payment_intent_id,
        meal_plan_id: input.meal_plan_id,
        check_in_date: input.check_in_date,
        check_out_date: input.check_out_date,
        adults: input.adults,
        capturePayment: async () => {
          await stripe.paymentIntents.capture(intent.id);
          isCaptured = true;
        },
      });
    } catch (error) {
      // Two requests racing with the same payment: the unique index rejects the second.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_ERROR
      )
        throw ERRORS.PAYMENT_ALREADY_USED;

      await releasePayment(intent.id, isCaptured);
      throw error;
    }
  },

  checkin: async (reservationId: number, staffId: number) => {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
    if (reservation.status === ReservationStatus.CHECKED_IN)
      throw ERRORS.ALREADY_CHECKED_IN;
    if (reservation.status !== ReservationStatus.CONFIRMED)
      throw ERRORS.NOT_CONFIRMED;

    const checkedIn = await prisma.$transaction(async (tx) => {
      await tx.room.update({
        where: { id: reservation.room_id },
        data: { status: RoomStatus.OCCUPIED },
      });

      return tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.CHECKED_IN,
          checked_in_at: new Date(),
          checked_in_by: staffId,
        },
        select: reservationSelect,
      });
    });

    EventsService.publish(
      { type: "reservation.checked_in", data: getEventData(checkedIn) },
      getRoomStatusEvent({ room: checkedIn.room, status: RoomStatus.OCCUPIED }),
    );
    return checkedIn;
  },

  checkout: async (
    reservationId: number,
    { payment_method }: CheckoutInput,
    staffId: number,
  ) => {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        invoice: {
          include: { items: true, payments: true },
        },
      },
    });

    if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
    if (reservation.status !== ReservationStatus.CHECKED_IN)
      throw ERRORS.NOT_CHECKED_IN;

    const invoice = reservation.invoice;
    if (!invoice) throw ERRORS.INVOICE_NOT_FOUND;

    const totalPaid = invoice.payments
      .filter((p) => p.status === PaymentStatus.COMPLETED)
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const remaining =
      Math.round((Number(invoice.total) - totalPaid) * 100) / 100;

    const checkedOut = await prisma.$transaction(async (tx) => {
      if (remaining > 0) {
        await PaymentService.createPaymentInTx({
          tx,
          invoice_id: invoice.id,
          amount: remaining,
          method: payment_method as PaymentMethod,
        });
      }

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: InvoiceStatus.PAID },
      });

      await tx.room.update({
        where: { id: reservation.room_id },
        data: { status: RoomStatus.DIRTY },
      });

      return tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.CHECKED_OUT,
          checked_out_at: new Date(),
          checked_out_by: staffId,
        },
        select: reservationSelect,
      });
    });

    EventsService.publish(
      { type: "reservation.checked_out", data: getEventData(checkedOut) },
      getRoomStatusEvent({ room: checkedOut.room, status: RoomStatus.DIRTY }),
    );
    if (remaining > 0) {
      EventsService.publish({
        type: "payment.completed",
        data: { reservation_id: reservationId, amount: remaining, method: payment_method },
      });
    }
    return checkedOut;
  },

  getById: async (reservationId: number) => {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      select: reservationSelect,
    });
    if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
    return reservation;
  },

  getAll: async () => {
    return await prisma.reservation.findMany({
      select: reservationSelect,
      orderBy: {
        created_at: "desc",
      },
    });
  },
  getTodaysCheckIns: async () => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfToday.getDate() + 1);

    return await prisma.reservation.findMany({
      where: {
        check_in_date: {
          gte: startOfToday,
          lt: startOfTomorrow,
        },
        status: {
          in: [
            ReservationStatus.CONFIRMED,
            ReservationStatus.CHECKED_IN,
            ReservationStatus.NO_SHOW,
          ],
        },
      },
      select: reservationSelect,
      orderBy: {
        created_at: "desc",
      },
    });
  },

  noShow: async (reservationId: number) => {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
    if (reservation.status !== ReservationStatus.CONFIRMED)
      throw ERRORS.CANNOT_NO_SHOW;

    const noShow = await prisma.$transaction(async (tx) => {
      await tx.room.update({
        where: { id: reservation.room_id },
        data: { status: RoomStatus.AVAILABLE },
      });

      return tx.reservation.update({
        where: { id: reservationId },
        data: { status: ReservationStatus.NO_SHOW },
        select: reservationSelect,
      });
    });

    EventsService.publish(
      { type: "reservation.no_show", data: getEventData(noShow) },
      getRoomStatusEvent({ room: noShow.room, status: RoomStatus.AVAILABLE }),
    );
    return noShow;
  },

  getTodaysCheckOuts: async () => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfToday.getDate() + 1);

    return await prisma.reservation.findMany({
      where: {
        OR: [
          // Scheduled to check out today (not yet checked out)
          {
            check_out_date: { gte: startOfToday, lt: startOfTomorrow },
            status: ReservationStatus.CHECKED_IN,
          },
          // Actually checked out today (even if scheduled for another date)
          {
            checked_out_at: { gte: startOfToday, lt: startOfTomorrow },
            status: ReservationStatus.CHECKED_OUT,
          },
        ],
      },
      select: reservationSelect,
      orderBy: { created_at: "desc" },
    });
  },

  getMyReservations: async (userId: number) => {
    return await prisma.reservation.findMany({
      where: {
        guest: {
          user_id: userId,
        },
      },
      select: reservationSelect,
      orderBy: {
        check_in_date: "desc",
      },
    });
  },

  cancelReservation: async (reservationId: number) => {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });
    if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
    if (reservation.status !== ReservationStatus.CONFIRMED)
      throw {
        status: 400,
        message: "Only CONFIRMED reservations can be cancelled",
      };

    const hoursUntilCheckIn =
      (reservation.check_in_date.getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursUntilCheckIn < 48)
      throw {
        status: 400,
        message: "Reservations cannot be cancelled less than 48 hours before check-in",
      };

    const invoice = await prisma.invoice.findUnique({
      where: { reservation_id: reservationId },
      include: { payments: true },
    });

    const stripePayment = invoice?.payments.find(
      (p) => p.stripe_payment_intent_id,
    );
    if (stripePayment?.stripe_payment_intent_id) {
      await stripe.refunds.create({
        payment_intent: stripePayment.stripe_payment_intent_id,
      });
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      if (invoice) {
        if (stripePayment) {
          await tx.payment.update({
            where: { id: stripePayment.id },
            data: { status: PaymentStatus.REFUNDED },
          });
        }

        await tx.invoice.update({
          where: { id: invoice.id },
          data: { status: InvoiceStatus.CANCELLED },
        });
      }

      return tx.reservation.update({
        where: { id: reservationId },
        data: { status: ReservationStatus.CANCELLED },
        select: reservationSelect,
      });
    });

    EventsService.publish({ type: "reservation.cancelled", data: getEventData(cancelled) });
    if (stripePayment) {
      EventsService.publish({
        type: "payment.refunded",
        data: {
          reservation_id: reservationId,
          amount: Number(stripePayment.amount),
          method: stripePayment.method,
        },
      });
    }
    return cancelled;
  },
};
