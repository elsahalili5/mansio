import { z } from "zod";
import { Shift } from "../../generated/prisma/enums.ts";
import { numericStringSchema } from "../../lib/validations.ts";

export const shiftEnum = z.enum([Shift.MORNING, Shift.AFTERNOON, Shift.NIGHT]);

export const updateStaffSchema = z.object({
  phone_number: z
    .union([
      z.string().regex(/^\+?[\d\s\-().]{6,20}$/, "Phone number can only contain digits, spaces, +, -, (, )"),
      z.literal(""),
    ])
    .optional(),
  shift: shiftEnum.optional(),
  is_active: z.boolean().optional(),
});

export const staffIdParamSchema = z.object({
  id: numericStringSchema,
});
