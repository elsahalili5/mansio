import { randomUUID } from "node:crypto";
import { EVENTS_TOPIC, kafka } from "@lib/kafka.ts";
import type { EventFeed, HotelEvent, HotelEventInput } from "./events.types.ts";
import { addToFeed } from "./utils/add-to-feed.ts";
import { parseEvent } from "./utils/parse-event.ts";

const FEED_LIMIT = 20;
const PARTITIONS = 3;
const RETRY_MS = 15_000;

type FeedListener = (feed: EventFeed) => void;

const producer = kafka?.producer();
const listeners = new Set<FeedListener>();
let feed: EventFeed = { status: kafka ? "connecting" : "off", events: [] };
let isProducerReady = false;

const updateFeed = (changes: Partial<EventFeed>) => {
  feed = { ...feed, ...changes };
  listeners.forEach((listener) => listener(feed));
};

// Events about the same booking or room share a key, so Kafka keeps them in order.
const getKey = (event: HotelEventInput) =>
  event.type === "room.status_changed"
    ? `room-${event.data.room_id}`
    : `reservation-${event.data.reservation_id}`;

const createTopic = async () => {
  if (!kafka) return;
  const admin = kafka.admin();
  try {
    await admin.connect();
    await admin.createTopics({
      topics: [{ topic: EVENTS_TOPIC, numPartitions: PARTITIONS }],
    });
  } finally {
    await admin.disconnect();
  }
};

const startConsumer = async () => {
  if (!kafka) return;
  // A new group on every start reads the topic again, which refills the feed after a restart.
  const consumer = kafka.consumer({ groupId: `dashboard-feed-${randomUUID()}` });
  consumer.on(consumer.events.GROUP_JOIN, () => updateFeed({ status: "live" }));
  consumer.on(consumer.events.CRASH, ({ payload }) => {
    updateFeed({ status: "connecting" });
    // kafkajs restarts by itself only after errors it can retry.
    if (!payload.restart) scheduleStart();
  });

  try {
    await consumer.connect();
    await consumer.subscribe({ topic: EVENTS_TOPIC, fromBeginning: true });
    await consumer.run({
      eachMessage: async ({ message }) => {
        const event = parseEvent(message.value?.toString() ?? "");
        if (!event) return;
        updateFeed({ events: addToFeed({ events: feed.events, event, limit: FEED_LIMIT }) });
      },
    });
  } catch (error) {
    await consumer.disconnect();
    throw error;
  }
};

const scheduleStart = () => {
  setTimeout(() => void EventsService.start(), RETRY_MS);
};

export const EventsService = {
  start: async () => {
    if (!producer) return;
    try {
      await createTopic();
      await producer.connect();
      isProducerReady = true;
      await startConsumer();
    } catch (error) {
      console.warn(`Kafka is not reachable, trying again in ${RETRY_MS / 1000}s:`, String(error));
      scheduleStart();
    }
  },

  /**
   * Call it after the change is saved. It does not wait and never throws, so a booking
   * works the same when Kafka is down. The event is then lost, the booking is not.
   */
  publish: (...inputs: HotelEventInput[]) => {
    if (!producer) return;
    if (!isProducerReady) {
      console.warn("Kafka is not connected, events not sent:", inputs.map(({ type }) => type));
      return;
    }

    const occurred_at = new Date().toISOString();
    const messages = inputs.map((input) => {
      const event: HotelEvent = { ...input, id: randomUUID(), occurred_at };
      return { key: getKey(input), value: JSON.stringify(event) };
    });
    producer
      .send({ topic: EVENTS_TOPIC, messages })
      .catch((error: unknown) => console.error("Failed to send events to Kafka", error));
  },

  /** Calls the listener with the feed now and after every change. Returns the unsubscribe function. */
  subscribe: (listener: FeedListener) => {
    listeners.add(listener);
    listener(feed);
    return () => {
      listeners.delete(listener);
    };
  },
};
