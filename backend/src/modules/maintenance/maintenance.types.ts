import { z } from "zod";
import {
  assignMaintenanceRequestSchema,
  createMaintenanceRequestSchema,
  maintenanceIdParamSchema,
  updateMaintenanceStatusSchema,
} from "./maintenance.schema.ts";
import type { MaintenancePriority, TaskStatus } from "../../generated/prisma/enums.ts";

export type CreateMaintenanceRequestInput = z.infer<typeof createMaintenanceRequestSchema>;
export type UpdateMaintenanceStatusInput = z.infer<typeof updateMaintenanceStatusSchema>;
export type AssignMaintenanceRequestInput = z.infer<typeof assignMaintenanceRequestSchema>;
export type MaintenanceIdParam = z.infer<typeof maintenanceIdParamSchema>;

export type MaintenanceRequestResponse = {
  id: number;
  title: string;
  description: string | null;
  priority: MaintenancePriority;
  status: TaskStatus;
  created_at: string;
  finished_at: string | null;
  room: { id: number; room_number: string; floor: number };
  staff: {
    id: number;
    user: { id: number; first_name: string; last_name: string };
  } | null;
  reported_by: { id: number; first_name: string; last_name: string } | null;
};
