import { Router } from "express";
import { ROLES } from "@lib/roles.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import { validateRequestMiddleware } from "@shared/middleware/validateRequest.middleware.ts";
import { ReportsController } from "./reports.controller.ts";
import { reportQuerySchema } from "./reports.schema.ts";

const router = Router();

router.get(
  "/",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER]),
  validateRequestMiddleware(reportQuerySchema, "query"),
  ReportsController.getYearReport,
);

export default router;
