import { Router } from "express";
import { ROLES } from "@lib/roles.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import { validateRequestMiddleware } from "@shared/middleware/validateRequest.middleware.ts";
import { MaintenanceController } from "./maintenance.controller.ts";
import {
  assignMaintenanceRequestSchema,
  createMaintenanceRequestSchema,
  maintenanceIdParamSchema,
  updateMaintenanceStatusSchema,
} from "./maintenance.schema.ts";

const STAFF_ROLES = [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING];
const MANAGER_ROLES = [ROLES.ADMIN, ROLES.MANAGER];

const router = Router();

router.get("/", authMiddleware, roleMiddleware(STAFF_ROLES), MaintenanceController.getAll);

router.post(
  "/",
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  validateRequestMiddleware(createMaintenanceRequestSchema),
  MaintenanceController.create,
);

router.patch(
  "/:id/status",
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  validateRequestMiddleware(maintenanceIdParamSchema, "params"),
  validateRequestMiddleware(updateMaintenanceStatusSchema),
  MaintenanceController.updateStatus,
);

router.patch(
  "/:id/assign",
  authMiddleware,
  roleMiddleware(MANAGER_ROLES),
  validateRequestMiddleware(maintenanceIdParamSchema, "params"),
  validateRequestMiddleware(assignMaintenanceRequestSchema),
  MaintenanceController.assign,
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware(MANAGER_ROLES),
  validateRequestMiddleware(maintenanceIdParamSchema, "params"),
  MaintenanceController.delete,
);

export default router;
