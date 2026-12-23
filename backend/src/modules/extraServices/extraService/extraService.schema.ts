import { numericStringSchema } from "../../../lib/validations.ts";
import { z } from "zod";

export const extraServiceIdParamSchema = z.object({
  id: numericStringSchema,
});

export const createExtraServiceSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
    price: z.number().positive("Price must be positive"),
    is_active: z.boolean(),
    is_available_24h: z.boolean(),
    available_from: z.string().trim(),
    available_until: z.string().trim(),
    category_id: z.number().int().positive("Category is required"),
  })
  .refine(
    (data) => data.is_available_24h || (!!data.available_from && !!data.available_until),
    { message: "Available hours are required when not available 24h", path: ["available_from"] },
  )
  .refine(
    (data) => !data.available_from || !data.available_until || data.available_until > data.available_from,
    { message: "Available until must be after available from", path: ["available_until"] },
  );

export const updateExtraServiceSchema = z
  .object({
    name: z.string().trim().min(1, "Name cannot be empty").optional(),
    description: z.string().trim().optional(),
    price: z.coerce.number().positive("Price must be positive").optional(),
    is_active: z.boolean().optional(),
    is_available_24h: z.boolean().optional(),
    available_from: z.string().trim().optional(),
    available_until: z.string().trim().optional(),
    category_id: z.coerce.number().int().positive().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "No fields provided to update",
  });
