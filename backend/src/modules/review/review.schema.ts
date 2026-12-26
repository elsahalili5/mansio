import { z } from "zod";

export const createReviewSchema = z.object({
  reservation_id: z.number({ message: "Reservation is required" }).int().positive("Invalid reservation"),
  rating: z.number({ message: "Rating is required" }).int().min(1, "Rating must be at least 1").max(5, "Rating cannot exceed 5"),
  title: z.string().trim().max(100, "Title cannot exceed 100 characters").optional(),
  comment: z.string().trim().max(1000, "Comment cannot exceed 1000 characters").optional(),
});

export const reviewIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "Invalid review ID"),
});
