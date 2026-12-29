import { z } from "zod";
import {
  userLoginSchema,
  userRegisterSchema,
  refreshTokenSchema,
  logoutSchema,
} from "./auth.schema";
import type { AuthUser } from "@lib/types.ts";
import type { Prisma } from "@generated/prisma/client.ts";

export type RegisterUserInput = z.infer<typeof userRegisterSchema>;
export type LoginUserInput = z.infer<typeof userLoginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;

export type LoginUserResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

// matches the select in AuthService.registerUser (safeUserSelect + guest_profile + created_at)
export type RegisterUserResponse = {
  user: Prisma.UserGetPayload<{
    select: {
      id: true;
      first_name: true;
      last_name: true;
      email: true;
      status: true;
      email_confirmed: true;
      user_roles: true;
      guest_profile: true;
      created_at: true;
    };
  }>;
};

export type RefreshTokenResponse = {
  accessToken: string;
  refreshToken: string;
};
