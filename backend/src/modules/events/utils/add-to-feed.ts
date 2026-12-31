import type { HotelEvent } from "../events.types.ts";

type AddToFeedParams = { events: HotelEvent[]; event: HotelEvent; limit: number };

/** Newest first. Kafka can deliver twice, and only keeps the order within one partition. */
export const addToFeed = ({ events, event, limit }: AddToFeedParams) =>
  events.some(({ id }) => id === event.id)
    ? events
    : [event, ...events]
        .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
        .slice(0, limit);
