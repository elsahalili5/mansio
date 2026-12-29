import { Router } from "express";
import { ROLES } from "@lib/roles.ts";
import { reportQuerySchema } from "@modules/reports/reports.schema.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import { validateRequestMiddleware } from "@shared/middleware/validateRequest.middleware.ts";
import { AnalyticsController } from "./analytics.controller.ts";

const router = Router();

router.get(
  "/",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER]),
  validateRequestMiddleware(reportQuerySchema, "query"),
  AnalyticsController.getYearAnalytics,
);

router.get(
  "/insights",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER]),
  AnalyticsController.getInsights,
);

router.get(
  "/cancellation-model",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER]),
  AnalyticsController.getCancellationModel,
);

router.get(
  "/cancellation-risks",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]),
  AnalyticsController.getCancellationRisks,
);

export default router;
