import type { z } from "zod";
import type { Request, Response, NextFunction } from "express";

type RequestPart = "body" | "params" | "query";

export const validateRequestMiddleware =
  (schema: z.ZodType, source: RequestPart = "body") =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: result.error.flatten(),
      });
    }

    // Express 5 exposes req.query as a getter, so redefine instead of assigning.
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      configurable: true,
    });

    next();
  };
