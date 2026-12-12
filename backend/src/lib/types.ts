import type { Request } from "express";
import type { Prisma } from "@generated/prisma/client.ts";
import type { authUserInclude } from "@lib/constants.ts";

export type AuthUser = Prisma.UserGetPayload<{
  include: typeof authUserInclude;
  omit: { password_hash: true };
}>;

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export type TypedRequest<
  Body = unknown,
  Params = Record<string, string>,
  Query = unknown,
> = Request<Params, unknown, Body, Query>;
