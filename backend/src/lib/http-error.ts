import type { Response } from "express";

export class HttpError extends Error {
  readonly status: number;

  constructor({ status, message }: { status: number; message: string }) {
    super(message);
    this.status = status;
  }
}

export const handleError = ({
  res,
  error,
  fallbackMessage,
}: {
  res: Response;
  error: unknown;
  fallbackMessage: string;
}) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error(error);
  return res.status(500).json({ error: fallbackMessage });
};
