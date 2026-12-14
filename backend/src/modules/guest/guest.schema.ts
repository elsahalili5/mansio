import { numericStringSchema } from "../../lib/validations.ts";
import { z } from "zod";

export const guestIdParamSchema = z.object({
  id: numericStringSchema,
});

const optionalString = (min: number, message: string) =>
  z.union([z.string().trim().min(min, message), z.literal("")]).optional();

export const updateGuestSchema = z.object({
  first_name: optionalString(1, "First name cannot be empty"),
  last_name: optionalString(1, "Last name cannot be empty"),
  email: z.string().trim().check(z.email("Please enter a valid email address")).optional(),
  phone_number: z.union([z.string().regex(/^\+?\d{6,20}$/, "Please enter a valid phone number"), z.literal("")]).optional(),
  address: optionalString(3, "Address must be at least 3 characters"),
  city: optionalString(2, "City must be at least 2 characters"),
  country: optionalString(2, "Country must be at least 2 characters"),
  passport_number: optionalString(5, "Passport number must be at least 5 characters"),
  date_of_birth: z
    .union([
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date"),
      z.literal(""),
    ])
    .optional(),
});
