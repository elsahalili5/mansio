import { z } from "zod";
import { ROLES } from "../../lib/roles.ts";
import { numericStringSchema } from "../../lib/validations.ts";

const passwordSchema = z
  .string()
  .trim()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");

const emailSchema = z
  .string()
  .trim()
  .check(
    z.minLength(1, "Email is required"),
    z.email("Please enter a valid email address"),
  );

const optionalString = (min: number, message: string) =>
  z.union([z.string().trim().min(min, message), z.literal("")]).optional();

export const createGuestSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: emailSchema,
  password: passwordSchema,

  phone_number: optionalString(6, "Please enter a valid phone number"),
  address: optionalString(3, "Address must be at least 3 characters"),
  city: optionalString(2, "City must be at least 2 characters"),
  country: optionalString(2, "Country must be at least 2 characters"),
  passport_number: optionalString(
    5,
    "Passport number must be at least 5 characters",
  ),
  date_of_birth: z
    .union([
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date"),
      z.literal(""),
    ])
    .optional(),
});

export const createStaffSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: emailSchema,
  password: passwordSchema,

  role: z.enum(
    [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
    { error: "Please select a valid role" },
  ),

  phone_number: optionalString(6, "Please enter a valid phone number"),
  shift: z.enum(["MORNING", "AFTERNOON", "NIGHT"], { error: "Please select a valid shift" }).optional(),
});

export const updateUserSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").optional(),
  last_name: z.string().trim().min(1, "Last name is required").optional(),
  email: emailSchema.optional(),
  password: passwordSchema.optional(),
  status: z.enum(["PENDING", "ACTIVE", "LOCKED", "DISABLED"], { error: "Please select a valid status" }).optional(),
  role: z
    .enum([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING], { error: "Please select a valid role" })
    .optional(),
});

export const userIdParamSchema = z.object({
  userId: numericStringSchema,
});
