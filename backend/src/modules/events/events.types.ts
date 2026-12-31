import { z } from "zod";
import { hotelEventInputSchema, hotelEventSchema } from "./events.schema.ts";

export type HotelEventInput = z.infer<typeof hotelEventInputSchema>;
export type HotelEvent = z.infer<typeof hotelEventSchema>;

export type EventFeed = {
  status: "off" | "connecting" | "live";
  events: HotelEvent[];
};
