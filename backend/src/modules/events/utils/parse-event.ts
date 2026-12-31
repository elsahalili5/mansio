import { hotelEventSchema } from "../events.schema.ts";
import type { HotelEvent } from "../events.types.ts";

// Anything can be written to a topic, so a message that is not a valid event is skipped.
export const parseEvent = (message: string): HotelEvent | null => {
  try {
    return hotelEventSchema.safeParse(JSON.parse(message)).data ?? null;
  } catch {
    return null;
  }
};
