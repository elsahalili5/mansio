import { Kafka, logLevel } from "kafkajs";

export const EVENTS_TOPIC = "hotel-events";

const brokers = (process.env.KAFKA_BROKERS ?? "")
  .split(",")
  .map((broker) => broker.trim())
  .filter(Boolean);

// Without KAFKA_BROKERS the app runs as before, just without live events.
export const kafka =
  brokers.length > 0
    ? new Kafka({ clientId: "mansio-backend", brokers, logLevel: logLevel.NOTHING })
    : null;
