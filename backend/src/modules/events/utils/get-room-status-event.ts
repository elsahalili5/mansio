import type { RoomStatus } from "@generated/prisma/enums.ts";
import type { HotelEventInput } from "../events.types.ts";

type RoomStatusEventParams = {
  room: { id: number; room_number: string };
  status: RoomStatus;
};

export const getRoomStatusEvent = ({ room, status }: RoomStatusEventParams): HotelEventInput => ({
  type: "room.status_changed",
  data: { room_id: room.id, room_number: room.room_number, status },
});
