import { z } from "zod";
import { ROLES } from "@lib/roles.ts";
import { numericStringSchema } from "@lib/validations.ts";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores bytes after 72

const passwordSchema = z
  .string()
  .trim()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH, `Password must be at most ${MAX_PASSWORD_LENGTH} characters`);

const emailSchema = z
  .string()
  .trim()
  .check(
    z.minLength(1, "Email is required"),
    z.email("Please enter a valid email address"),
  );

export const updateUserSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").optional(),
  last_name: z.string().trim().min(1, "Last name is required").optional(),
  email: emailSchema.optional(),
  password: passwordSchema.optional(),
  status: z
    .enum(["PENDING", "ACTIVE", "LOCKED", "DISABLED"], {
      error: "Please select a valid status",
    })
    .optional(),
  role: z
    .enum([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING], {
      error: "Please select a valid role",
    })
    .optional(),
});

export const userIdParamSchema = z.object({
  userId: numericStringSchema,
});
