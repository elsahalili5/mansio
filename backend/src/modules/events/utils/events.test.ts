import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { HotelEvent } from "../events.types.ts";
import { addToFeed } from "./add-to-feed.ts";
import { parseEvent } from "./parse-event.ts";

const createEvent = (minute: number): HotelEvent => ({
  id: randomUUID(),
  occurred_at: new Date(Date.UTC(2026, 0, 1, 12, minute)).toISOString(),
  type: "room.status_changed",
  data: { room_id: 1, room_number: "101", status: "DIRTY" },
});

test("addToFeed keeps the newest events first, up to the limit", () => {
  const [first, second, third] = [createEvent(1), createEvent(2), createEvent(3)];
  const events = [third, first, second].reduce<HotelEvent[]>(
    (feed, event) => addToFeed({ events: feed, event, limit: 2 }),
    [],
  );
  assert.deepEqual(events, [third, second]);
});

test("addToFeed ignores an event it already has", () => {
  const event = createEvent(1);
  assert.deepEqual(addToFeed({ events: [event], event, limit: 5 }), [event]);
});

test("parseEvent reads a valid event and skips the rest", () => {
  const event = createEvent(1);
  assert.deepEqual(parseEvent(JSON.stringify(event)), event);
  assert.equal(parseEvent("not json"), null);
  assert.equal(parseEvent(JSON.stringify({ ...event, type: "unknown" })), null);
});
