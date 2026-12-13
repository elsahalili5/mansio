import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "@lib/prisma.ts";
import { UserStatus } from "@generated/prisma/enums.ts";
import { AuthRequest } from "@lib/types.ts";
import { ACCESS_SECRET } from "@lib/jwt.ts";

if (!process.env.JWT_ACCESS_SECRET) {
  throw new Error("JWT_ACCESS_SECRET is missing in .env file");
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Unauthorized: No token provided",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized: Invalid token format",
      });
    }

    const decoded = jwt.verify(token, ACCESS_SECRET) as {
      userId: number;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        user_roles: { include: { role: true } },
        guest_profile: true,
        staff_profile: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "Unauthorized: User not found",
      });
    }

    if (user.status === UserStatus.LOCKED) {
      return res.status(403).json({
        message: "Forbidden: Account is locked",
      });
    }

    if (user.status === UserStatus.DISABLED) {
      return res.status(403).json({
        message: "Forbidden: Account is disabled",
      });
    }

    if (user.status === UserStatus.PENDING) {
      return res.status(403).json({
        message: "Forbidden: Account not activated",
      });
    }

    req.user = user;

    console.log(`Authenticated user: ${user.email} (ID: ${user.id})`);

    next();
  } catch (error) {
    console.log("Authentication error:", error);
    return res.status(401).json({
      message: "Unauthorized: Invalid or expired token",
    });
  }
};

// export const authMiddleware = async (
//   req: AuthRequest,
//   res: Response,
//   next: NextFunction,
// ) => {
//   try {
//     const authHeader = req.headers.authorization;

//     if (!authHeader) {
//       return res.status(401).json({ message: "No token provided" });
//     }

//     const token = authHeader.split(" ")[1];

//     if (!token) {
//       return res.status(401).json({ message: "Invalid token format" });
//     }

//     let decoded: any;

//     try {
//       decoded = jwt.verify(token, ACCESS_SECRET);
//     } catch (err: any) {
//       if (err.name === "TokenExpiredError") {
//         return res.status(401).json({ message: "Token expired" });
//       }

//       return res.status(401).json({ message: "Invalid token" });
//     }

//     const user = await prisma.user.findUnique({
//       where: { id: decoded.userId },
//       include: {
//         user_roles: { include: { role: true } },
//         guest_profile: true,
//         staff_profile: true,
//       },
//     });

//     if (!user) {
//       return res.status(401).json({ message: "User not found" });
//     }

//     if (
//       user.status === UserStatus.LOCKED ||
//       user.status === UserStatus.DISABLED ||
//       user.status === UserStatus.PENDING
//     ) {
//       return res.status(403).json({
//         message: `Account is ${user.status.toLowerCase()}`,
//       });
//     }

//     req.user = user;
//     next();
//   } catch (error) {
//     return res.status(500).json({ message: "Internal server error" });
//   }
// };
