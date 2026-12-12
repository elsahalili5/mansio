import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores bytes after 72

const passwordSchema = z
  .string()
  .trim()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH, `Password must be at most ${MAX_PASSWORD_LENGTH} characters`);

export const userRegisterSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: z.email("Invalid email format").trim(),
  password: passwordSchema,
});

export const userLoginSchema = z.object({
  email: z.email("Please enter a valid email address").trim(),
  password: passwordSchema,
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, "Refresh token required"),
});

export const logoutSchema = z.object({
  refreshToken: z.string().trim().min(10, "Invalid refresh token"),
});
