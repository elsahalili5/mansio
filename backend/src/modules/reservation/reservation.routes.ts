import { Router } from "express";
import { ReservationController } from "./reservation.controller.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { validateRequestMiddleware } from "@shared/middleware/validateRequest.middleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import {
  availabilityQuerySchema,
  createPaymentIntentSchema,
  createReservationGuestSchema,
  checkoutSchema,
  reservationIdParamSchema,
} from "./reservation.schema.ts";

const router = Router();

router.get(
  "/availability",
  authMiddleware,
  validateRequestMiddleware(availabilityQuerySchema, "query"),
  ReservationController.checkAvailability,
);


router.post(
  "/payment-intent",
  authMiddleware,
  roleMiddleware(["GUEST"]),
  validateRequestMiddleware(createPaymentIntentSchema, "body"),
  ReservationController.createPaymentIntent,
);

router.post(
  "/",
  authMiddleware,
  roleMiddleware(["GUEST"]),
  validateRequestMiddleware(createReservationGuestSchema, "body"),
  ReservationController.createReservation,
);


router.post(
  "/:id/checkin",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(reservationIdParamSchema, "params"),
  ReservationController.checkin,
);


router.post(
  "/:id/checkout",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(reservationIdParamSchema, "params"),
  validateRequestMiddleware(checkoutSchema, "body"),
  ReservationController.checkout,

);
router.get(
  "/my-reservations",
  authMiddleware,
  roleMiddleware(["GUEST"]),
  ReservationController.getMyReservations,
);

router.get(
  "/",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  ReservationController.getAll,
);

router.post(
  "/:id/no-show",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(reservationIdParamSchema, "params"),
  ReservationController.noShow,
);

router.get(
  "/today/arrivals",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  ReservationController.getTodaysCheckIns,
);

router.get(
  "/today/departures",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  ReservationController.getTodaysCheckOuts,
);
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(reservationIdParamSchema, "params"),
  ReservationController.getById,
);

router.post(
  "/:id/cancel",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(reservationIdParamSchema, "params"),
  ReservationController.cancelReservation,
);

export default router;