import type { Response } from "express";
import { AuthService } from "./auth.service.ts";
import type {
  LoginUserInput,
  RegisterUserInput,
  RefreshTokenInput,
  LogoutInput,
} from "./auth.types.ts";
import type { AuthRequest, TypedRequest } from "@lib/types.ts";
import { HttpError } from "@lib/http-error.ts";

const handleError = ({
  res,
  error,
  fallbackMessage,
}: {
  res: Response;
  error: unknown;
  fallbackMessage: string;
}) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({ error: fallbackMessage });
};

export const AuthController = {
  registerUser: async (req: TypedRequest<RegisterUserInput>, res: Response) => {
    try {
      const result = await AuthService.registerUser(req.body);
      return res
        .status(201)
        .json({ message: "User registered as GUEST", data: result });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Registration failed" });
    }
  },

  loginUser: async (req: TypedRequest<LoginUserInput>, res: Response) => {
    try {
      const result = await AuthService.loginUser(req.body);
      return res.status(200).json({ message: "Login successful", data: result });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Login failed" });
    }
  },

  refreshToken: async (req: TypedRequest<RefreshTokenInput>, res: Response) => {
    try {
      const result = await AuthService.refreshAccessToken(req.body);
      return res.status(200).json({ message: "Token refreshed", data: result });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Token refresh failed" });
    }
  },

  logoutUser: async (req: TypedRequest<LogoutInput>, res: Response) => {
    try {
      const result = await AuthService.logoutUser(req.body);
      return res.status(200).json({ message: result.message });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Logout failed" });
    }
  },

  me: async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const user = await AuthService.getCurrentUser(req.user.id);
      return res
        .status(200)
        .json({ message: "Current user fetched", data: user });
    } catch (error) {
      return handleError({
        res,
        error,
        fallbackMessage: "Failed to fetch current user",
      });
    }
  },
};
