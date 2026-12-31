import { Router } from "express";
import { ROLES } from "@lib/roles.ts";
import { authMiddleware } from "@shared/middleware/authMiddleware.ts";
import { roleMiddleware } from "@shared/middleware/roleMiddleware.ts";
import { EventsController } from "./events.controller.ts";

const router = Router();

router.get(
  "/stream",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]),
  EventsController.streamFeed,
);

export default router;
