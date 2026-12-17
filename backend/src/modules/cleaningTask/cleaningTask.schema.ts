import { z } from "zod";
import { TaskStatus } from "../../generated/prisma/enums.ts";

export const cleaningTaskIdSchema = z.object({
  id: z.string().regex(/^[0-9]+$/, "Must be a numeric string"),
});

export const createCleaningTaskSchema = z.object({
  room_id: z
    .number({ message: "Please select a room" })
    .int()
    .positive("Please select a room"),
  staff_id: z
    .number({ message: "Please select a housekeeper" })
    .int()
    .positive("Please select a housekeeper"),
  due_date: z.string().optional(),
  notes: z
    .string()
    .trim()
    .max(500, "Notes cannot exceed 500 characters")
    .optional(),
});

export const updateCleaningTaskStatusSchema = z.object({
  status: z.enum(TaskStatus),
});

export const getCleaningTasksQuerySchema = z.object({
  status: z.enum(TaskStatus).optional(),
});
