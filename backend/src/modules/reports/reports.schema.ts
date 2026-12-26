import { z } from "zod";

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

export const reportQuerySchema = z.object({
  year: z.coerce.number().int().min(MIN_YEAR).max(MAX_YEAR),
});
