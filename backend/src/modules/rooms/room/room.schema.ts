import { z } from "zod";
import { RoomStatus } from "../../../generated/prisma/enums.ts";

export const roomIdSchema = z.object({
  id: z.string().regex(/^[0-9]+$/, "Must be a numeric string"),
});

export const createRoomSchema = z.object({
  room_number: z
    .string()
    .trim()
    .min(1, "Room number is required")
    .max(10, "Room number is too long"),

  floor: z
    .number({ message: "Floor is required" })
    .int()
    .min(0, "Floor cannot be negative"),

  room_type_id: z
    .number({ message: "Please select a room type" })
    .int()
    .positive("Please select a room type"),

  status: z.enum(Object.values(RoomStatus) as [string, ...string[]]),
});

export const updateRoomStatusSchema = z.object({
  status: z.enum(Object.values(RoomStatus) as [string, ...string[]]),
});

export const updateRoomSchema = createRoomSchema
  .omit({ status: true })
  .partial()
  .extend({ status: z.enum(Object.values(RoomStatus) as [string, ...string[]]).optional() })
  .refine(
    (data) =>
      data.room_number !== undefined ||
      data.floor !== undefined ||
      data.room_type_id !== undefined ||
      data.status !== undefined,
    {
      message: "At least one field must be provided for update",
    },
  );