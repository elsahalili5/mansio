import type { Response } from "express";
import { UserService } from "./user.service.ts";
import type { UpdateUserInput, UserIdParam } from "./user.types.ts";
import type { TypedRequest } from "@lib/types.ts";
import { handleError } from "@lib/http-error.ts";

export const UserController = {
  getUsers: async (_req: TypedRequest, res: Response) => {
    try {
      const users = await UserService.getUsers();
      return res.status(200).json(users);
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch users" });
    }
  },

  getUserById: async (req: TypedRequest<unknown, UserIdParam>, res: Response) => {
    try {
      const user = await UserService.getUserById(Number(req.params.userId));
      return res.status(200).json(user);
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch user" });
    }
  },

  updateUser: async (
    req: TypedRequest<UpdateUserInput, UserIdParam>,
    res: Response,
  ) => {
    try {
      const updatedUser = await UserService.updateUser({
        userId: Number(req.params.userId),
        updateData: req.body,
      });
      return res.status(200).json(updatedUser);
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to update user" });
    }
  },

  deleteUser: async (req: TypedRequest<unknown, UserIdParam>, res: Response) => {
    try {
      await UserService.deleteUser(Number(req.params.userId));
      return res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to delete user" });
    }
  },
};
