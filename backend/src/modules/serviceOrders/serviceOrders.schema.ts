import { z } from "zod";

export const createServiceOrderSchema = z.object({
  service_id: z.number({ message: "Service is required" }).int().positive("Invalid service"),
  quantity: z.number({ message: "Quantity is required" }).int().min(1, "Quantity must be at least 1"),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional(),
  reservation_id: z.number({ message: "Reservation is required" }).int().positive("Invalid reservation"),
});

export const serviceOrderIdParamSchema = z.object({
  id: z.coerce.number({ message: "Invalid ID" }).int().positive("ID must be a positive number"),
});

export type ServiceOrderIdParam = z.infer<typeof serviceOrderIdParamSchema>;

export const cancelServiceOrderSchema = z.object({
  reason: z.string().trim().max(500, "Reason cannot exceed 500 characters").optional(),
});
