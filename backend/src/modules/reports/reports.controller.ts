import type { Request, Response } from "express";
import { handleError } from "@lib/http-error.ts";
import { ReportsService } from "./reports.service.ts";

export const ReportsController = {
  getYearReport: async (req: Request, res: Response) => {
    try {
      const data = await ReportsService.getYearReport(Number(req.query.year));
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch report" });
    }
  },
};
