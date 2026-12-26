import { z } from "zod";
import { reportQuerySchema } from "./reports.schema.ts";

export type ReportQuery = z.infer<typeof reportQuerySchema>;

export type MonthReport = {
  month: number;
  revenue: number;
  booked_nights: number;
  occupancy: number;
};

export type ServiceReport = {
  id: number;
  name: string;
  quantity: number;
  revenue: number;
};

export type YearReportResponse = {
  year: number;
  total_revenue: number;
  total_reservations: number;
  total_booked_nights: number;
  average_occupancy: number;
  months: MonthReport[];
  top_services: ServiceReport[];
};
