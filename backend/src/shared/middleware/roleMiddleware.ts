import type { Response, NextFunction } from "express";
import type { AuthRequest } from "@lib/types.ts";
import type { RoleType } from "@lib/roles.ts";

export const roleMiddleware =
  (roles: RoleType[]) => (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: no user found" });
    }

    const userRoles = req.user.user_roles.map((userRole) => userRole.role.name);
    const hasRole = roles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      return res
        .status(403)
        .json({ message: "Forbidden: You don't have permission" });
    }

    next();
  };
