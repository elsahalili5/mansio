import { z } from "zod";
import { MaintenancePriority, TaskStatus } from "../../generated/prisma/enums.ts";

export const maintenanceIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "Must be a numeric string"),
});

export const createMaintenanceRequestSchema = z.object({
  room_id: z
    .number({ message: "Please select a room" })
    .int()
    .positive("Please select a room"),
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters")
    .optional(),
  priority: z.enum(MaintenancePriority),
});

export const updateMaintenanceStatusSchema = z.object({
  status: z.enum(TaskStatus),
});

export const assignMaintenanceRequestSchema = z.object({
  staff_id: z.number().int().positive().nullable(),
});
