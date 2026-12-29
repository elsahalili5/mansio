import type { Request, Response } from "express";
import { handleError } from "@lib/http-error.ts";
import { AnalyticsService } from "./analytics.service.ts";

export const AnalyticsController = {
  getCancellationModel: async (_req: Request, res: Response) => {
    try {
      const data = await AnalyticsService.getCancellationModel();
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch cancellation model" });
    }
  },

  getCancellationRisks: async (_req: Request, res: Response) => {
    try {
      const data = await AnalyticsService.getCancellationRisks();
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch cancellation risks" });
    }
  },

  getInsights: async (_req: Request, res: Response) => {
    try {
      const data = await AnalyticsService.getInsights();
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch insights" });
    }
  },

  getYearAnalytics: async (req: Request, res: Response) => {
    try {
      const data = await AnalyticsService.getYearAnalytics(Number(req.query.year));
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch analytics" });
    }
  },
};
