import bcrypt from "bcrypt";
import { prisma } from "@lib/prisma.ts";
import type { Prisma } from "@generated/prisma/client.ts";
import { HttpError } from "@lib/http-error.ts";
import { safeUserSelect } from "@lib/constants.ts";
import type { UpdateUserInput, UserResponse } from "./user.types.ts";

const SALT_ROUNDS = 10;

const findUserOrThrow = async (userId: number) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError({ status: 404, message: "User not found" });
  }
  return user;
};

export const UserService = {
  getUsers: (): Promise<UserResponse[]> =>
    prisma.user.findMany({ select: safeUserSelect, orderBy: { id: "asc" } }),

  getUserById: async (userId: number): Promise<UserResponse> => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });

    if (!user) {
      throw new HttpError({ status: 404, message: "User not found" });
    }

    return user;
  },

  updateUser: async ({
    userId,
    updateData,
  }: {
    userId: number;
    updateData: UpdateUserInput;
  }): Promise<UserResponse> => {
    await findUserOrThrow(userId);

    const data: Prisma.UserUpdateInput = {};

    if (updateData.first_name) data.first_name = updateData.first_name;
    if (updateData.last_name) data.last_name = updateData.last_name;
    if (updateData.status) data.status = updateData.status;

    if (updateData.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: updateData.email },
      });

      if (emailTaken && emailTaken.id !== userId) {
        throw new HttpError({ status: 409, message: "Email already in use" });
      }

      data.email = updateData.email;
    }

    if (updateData.password) {
      data.password_hash = await bcrypt.hash(updateData.password, SALT_ROUNDS);
    }

    if (updateData.role) {
      const roleRecord = await prisma.role.findUnique({
        where: { name: updateData.role },
      });

      if (!roleRecord) {
        throw new HttpError({ status: 404, message: "Role not found" });
      }

      // A user has one role: replace whatever they had.
      data.user_roles = {
        deleteMany: {},
        create: { role_id: roleRecord.id },
      };
    }

    if (Object.keys(data).length === 0) {
      throw new HttpError({ status: 400, message: "No fields to update" });
    }

    return prisma.user.update({
      where: { id: userId },
      data,
      select: safeUserSelect,
    });
  },

  deleteUser: async (userId: number) => {
    await findUserOrThrow(userId);

    await prisma.user.delete({ where: { id: userId } });
  },
};
