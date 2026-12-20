import { numericStringSchema } from "@lib/validations.ts";
import { z } from "zod";

export const paymentIdParamSchema = z.object({
  id: numericStringSchema,
});
