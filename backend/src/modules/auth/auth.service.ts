import bcrypt from "bcrypt";
import { prisma } from "@lib/prisma.ts";
import { UserStatus } from "@generated/prisma/enums.ts";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  REFRESH_TOKEN_EXPIRY_MS,
} from "@lib/jwt.ts";
import { HttpError } from "@lib/http-error.ts";
import { ROLES } from "@lib/roles.ts";
import { authUserInclude, safeUserSelect } from "@lib/constants.ts";
import type { AuthUser } from "@lib/types.ts";
import type {
  LoginUserInput,
  RegisterUserInput,
  RefreshTokenInput,
  LogoutInput,
  LoginUserResponse,
  RegisterUserResponse,
  RefreshTokenResponse,
} from "./auth.types.ts";

const SALT_ROUNDS = 10;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const BLOCKED_STATUSES: UserStatus[] = [
  UserStatus.LOCKED,
  UserStatus.DISABLED,
  UserStatus.PENDING,
];

const issueTokens = async (userId: number) => {
  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken(userId);

  await prisma.refreshTokens.create({
    data: {
      user_id: userId,
      token: refreshToken,
      expires: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
    },
  });

  return { accessToken, refreshToken };
};

export const AuthService = {
  registerUser: async (
    data: RegisterUserInput,
  ): Promise<RegisterUserResponse> => {
    const { first_name, last_name, email, password } = data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new HttpError({ status: 409, message: "User already exists" });
    }

    const guestRole = await prisma.role.findUnique({
      where: { name: ROLES.GUEST },
    });
    if (!guestRole) {
      throw new HttpError({ status: 500, message: "Guest role not found" });
    }

    const user = await prisma.user.create({
      data: {
        first_name,
        last_name,
        email,
        password_hash: await bcrypt.hash(password, SALT_ROUNDS),
        status: UserStatus.ACTIVE,
        user_roles: { create: { role_id: guestRole.id } },
        guest_profile: { create: {} },
      },
      select: { ...safeUserSelect, guest_profile: true, created_at: true },
    });

    return { user };
  },

  loginUser: async ({
    email,
    password,
  }: LoginUserInput): Promise<LoginUserResponse> => {
    const found = await prisma.user.findUnique({
      where: { email },
      include: authUserInclude,
    });

    if (!found) {
      throw new HttpError({ status: 401, message: "Invalid credentials" });
    }

    const { password_hash, ...user } = found;

    // Auto-unlock once the lockout window has passed.
    if (user.status === UserStatus.LOCKED) {
      if (!user.locked_until || user.locked_until > new Date()) {
        throw new HttpError({
          status: 403,
          message: user.locked_until
            ? `Account locked until ${user.locked_until.toISOString()}`
            : "Account access denied",
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          status: UserStatus.ACTIVE,
          access_failed_count: 0,
          locked_until: null,
        },
      });
      user.status = UserStatus.ACTIVE;
      user.access_failed_count = 0;
      user.locked_until = null;
    }

    if (BLOCKED_STATUSES.includes(user.status)) {
      throw new HttpError({ status: 403, message: "Account access denied" });
    }

    const isMatch = await bcrypt.compare(password, password_hash);

    if (!isMatch) {
      if (user.lockout_enabled) {
        const failedCount = user.access_failed_count + 1;
        const isLocking = failedCount >= MAX_FAILED_ATTEMPTS;
        const lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);

        await prisma.user.update({
          where: { id: user.id },
          data: {
            access_failed_count: failedCount,
            status: isLocking ? UserStatus.LOCKED : user.status,
            locked_until: isLocking ? lockedUntil : undefined,
          },
        });

        if (isLocking) {
          throw new HttpError({
            status: 403,
            message: `Account locked until ${lockedUntil.toISOString()}`,
          });
        }
      }

      throw new HttpError({ status: 401, message: "Invalid credentials" });
    }

    if (user.access_failed_count !== 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: { access_failed_count: 0 },
      });
      user.access_failed_count = 0;
    }

    const tokens = await issueTokens(user.id);

    return { user, ...tokens };
  },

  refreshAccessToken: async ({
    refreshToken,
  }: RefreshTokenInput): Promise<RefreshTokenResponse> => {
    let userId: number;
    try {
      userId = verifyRefreshToken(refreshToken).userId;
    } catch {
      throw new HttpError({ status: 401, message: "Invalid refresh token" });
    }

    const storedToken = await prisma.refreshTokens.findUnique({
      where: { token: refreshToken },
    });

    if (!storedToken) {
      throw new HttpError({ status: 401, message: "Invalid refresh token" });
    }
    if (storedToken.revoked) {
      throw new HttpError({ status: 401, message: "Token revoked" });
    }
    if (storedToken.expires < new Date()) {
      throw new HttpError({ status: 401, message: "Refresh token expired" });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new HttpError({ status: 401, message: "User not found" });
    }
    if (BLOCKED_STATUSES.includes(user.status)) {
      throw new HttpError({
        status: 403,
        message: "Account not allowed to refresh token",
      });
    }

    await prisma.refreshTokens.update({
      where: { token: refreshToken },
      data: { revoked: true },
    });

    return issueTokens(user.id);
  },

  logoutUser: async ({ refreshToken }: LogoutInput) => {
    const tokenRecord = await prisma.refreshTokens.findUnique({
      where: { token: refreshToken },
    });

    if (!tokenRecord) {
      throw new HttpError({ status: 401, message: "Invalid token" });
    }
    if (tokenRecord.revoked) {
      return { message: "Already logged out" };
    }

    await prisma.refreshTokens.update({
      where: { token: refreshToken },
      data: { revoked: true },
    });

    return { message: "Logged out successfully" };
  },

  getCurrentUser: async (userId: number): Promise<AuthUser> => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: authUserInclude,
      omit: { password_hash: true },
    });

    if (!user) {
      throw new HttpError({ status: 404, message: "User not found" });
    }

    return user;
  },
};
