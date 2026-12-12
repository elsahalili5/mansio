import type { Response, NextFunction } from "express";
import { prisma } from "@lib/prisma.ts";
import { UserStatus } from "@generated/prisma/enums.ts";
import type { AuthRequest } from "@lib/types.ts";
import { verifyAccessToken } from "@lib/jwt.ts";
import { authUserInclude } from "@lib/constants.ts";

const BLOCKED_STATUS_MESSAGES: Partial<Record<UserStatus, string>> = {
  [UserStatus.LOCKED]: "Forbidden: Account is locked",
  [UserStatus.DISABLED]: "Forbidden: Account is disabled",
  [UserStatus.PENDING]: "Forbidden: Account not activated",
};

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  let userId: number;
  try {
    userId = verifyAccessToken(token).userId;
  } catch {
    return res
      .status(401)
      .json({ message: "Unauthorized: Invalid or expired token" });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: authUserInclude,
    omit: { password_hash: true },
  });

  if (!user) {
    return res.status(401).json({ message: "Unauthorized: User not found" });
  }

  const blockedMessage = BLOCKED_STATUS_MESSAGES[user.status];
  if (blockedMessage) {
    return res.status(403).json({ message: blockedMessage });
  }

  req.user = user;
  next();
};
