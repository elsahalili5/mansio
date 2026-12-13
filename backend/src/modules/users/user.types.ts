import type { z } from "zod";
import type { Prisma } from "@generated/prisma/client.ts";
import type { updateUserSchema, userIdParamSchema } from "./user.schema.ts";
import type { safeUserSelect } from "@lib/constants.ts";

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserIdParam = z.infer<typeof userIdParamSchema>;

export type UserResponse = Prisma.UserGetPayload<{
  select: typeof safeUserSelect;
}>;
