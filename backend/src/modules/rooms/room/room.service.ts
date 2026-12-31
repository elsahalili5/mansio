import { prisma } from "@lib/prisma.ts";
import { HttpError } from "@lib/http-error.ts";
import { RoomStatus } from "@generated/prisma/enums.ts";
import {
  CreateRoomInput,
  UpdateRoomInput,
  UpdateRoomStatusInput,
} from "./room.types.ts";
import { EventsService } from "@modules/events/events.service.ts";
import { getRoomStatusEvent } from "@modules/events/utils/get-room-status-event.ts";
import { roomSelect } from "@lib/constants.ts";

const ROOM_ERRORS = {
  NOT_FOUND: new HttpError({ status: 404, message: "Room not found" }),
  DUPLICATE_NUMBER: (room_number: string) => new HttpError({
    status: 409,
    message: `Room number '${room_number}' is already taken`,
  }),
  HAS_RESERVATIONS: new HttpError({
    status: 409,
    message: "Cannot delete room. It has active reservations.",
  }),
};

export const RoomService = {
  getAll: async () => {
    return await prisma.room.findMany({
      orderBy: { room_number: "asc" },
      select: roomSelect,
    });
  },

  getById: async (id: number) => {
    const room = await prisma.room.findUnique({
      where: { id },
      select: roomSelect,
    });

    if (!room) throw ROOM_ERRORS.NOT_FOUND;
    return room;
  },

  create: async (data: CreateRoomInput) => {
    const existing = await prisma.room.findUnique({
      where: { room_number: data.room_number },
    });

    if (existing) throw ROOM_ERRORS.DUPLICATE_NUMBER(data.room_number);

    return await prisma.room.create({
      data: {
        room_number: data.room_number,
        floor: data.floor,
        room_type_id: data.room_type_id,
        status: data.status ?? RoomStatus.AVAILABLE,
      },
      select: roomSelect,
    });
  },

  update: async (id: number, data: UpdateRoomInput) => {
    const room = await RoomService.getById(id);

    if (data.room_number) {
      const conflict = await prisma.room.findFirst({
        where: { room_number: data.room_number, NOT: { id } },
      });
      if (conflict) throw ROOM_ERRORS.DUPLICATE_NUMBER(data.room_number);
    }

    const updated = await prisma.room.update({
      where: { id },
      data,
      select: roomSelect,
    });

    if (updated.status !== room.status) {
      EventsService.publish(getRoomStatusEvent({ room: updated, status: updated.status }));
    }
    return updated;
  },

  updateStatus: async (id: number, data: UpdateRoomStatusInput) => {
    const room = await RoomService.getById(id);

    const updated = await prisma.room.update({
      where: { id },
      data: { status: data.status },
      select: roomSelect,
    });

    if (updated.status !== room.status) {
      EventsService.publish(getRoomStatusEvent({ room: updated, status: updated.status }));
    }
    return updated;
  },

  delete: async (id: number) => {
    await RoomService.getById(id);

    const activeReservations = await prisma.reservation.count({
      where: {
        room_id: id,
        status: { notIn: ["CANCELLED", "CHECKED_OUT", "NO_SHOW"] },
      },
    });
    if (activeReservations > 0) throw ROOM_ERRORS.HAS_RESERVATIONS;

    await prisma.room.delete({ where: { id } });
  },

  getStats: async () => {
    const stats = await prisma.room.groupBy({
      by: ["status"],
      _count: { _all: true },
    });

    return stats.reduce((acc: Record<string, number>, curr) => {
      acc[curr.status] = curr._count._all;
      return acc;
    }, {});
  },
};
