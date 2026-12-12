import type { z } from "zod";
import type { Prisma } from "@generated/prisma/client.ts";
import type {
  userLoginSchema,
  userRegisterSchema,
  refreshTokenSchema,
  logoutSchema,
} from "./auth.schema.ts";
import type { AuthUser } from "@lib/types.ts";
import type { safeUserSelect } from "@lib/constants.ts";

export type RegisterUserInput = z.infer<typeof userRegisterSchema>;
export type LoginUserInput = z.infer<typeof userLoginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;

export type LoginUserResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export type RegisterUserResponse = {
  user: Prisma.UserGetPayload<{
    select: typeof safeUserSelect & { guest_profile: true; created_at: true };
  }>;
};

export type RefreshTokenResponse = {
  accessToken: string;
  refreshToken: string;
};
