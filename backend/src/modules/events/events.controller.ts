import type { Request, Response } from "express";
import { EventsService } from "./events.service.ts";

const HEARTBEAT_MS = 25_000;
// The login is only checked when a stream opens, so it has to reopen now and then.
const MAX_STREAM_MS = 10 * 60 * 1000;

export const EventsController = {
  // Server-sent events: one open response that gets a message on every change.
  streamFeed: (_req: Request, res: Response) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });

    const unsubscribe = EventsService.subscribe((feed) => {
      res.write(`data: ${JSON.stringify(feed)}\n\n`);
    });
    const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);
    const timeout = setTimeout(() => res.end(), MAX_STREAM_MS);

    res.on("close", () => {
      unsubscribe();
      clearInterval(heartbeat);
      clearTimeout(timeout);
    });
  },
};
