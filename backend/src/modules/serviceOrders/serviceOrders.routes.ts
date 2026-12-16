import { Router } from "express";
import { ServiceOrderController } from "./serviceOrders.controller.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { validateRequestMiddleware } from "@shared/middleware/validateRequest.middleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import {
  createServiceOrderSchema,
  serviceOrderIdParamSchema,
  cancelServiceOrderSchema,
} from "./serviceOrders.schema.ts";

const router = Router();

router.get(
  "/",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  ServiceOrderController.getAll,
);

router.post(
  "/",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(createServiceOrderSchema, "body"),
  ServiceOrderController.createServiceOrder,
);

router.get(
  "/reservation/:reservation_id",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST", "GUEST"]),
  ServiceOrderController.getByReservation,
);

router.get(
  "/:id",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(serviceOrderIdParamSchema, "params"),
  ServiceOrderController.getById as any,
);

router.post(
  "/:id/cancel",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(serviceOrderIdParamSchema, "params"),
  validateRequestMiddleware(cancelServiceOrderSchema, "body"),
  ServiceOrderController.cancelServiceOrder as any,
);

router.post(
  "/:id/mark-delivered",
  authMiddleware,
  roleMiddleware(["ADMIN", "MANAGER", "RECEPTIONIST"]),
  validateRequestMiddleware(serviceOrderIdParamSchema, "params"),
  ServiceOrderController.markAsDelivered as any,
);

export default router;
