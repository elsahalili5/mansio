export type MonthMetrics = {
  month: number;
  revenue: number;
  hotel_arrivals: number;
  partner_arrivals: number;
  booked_nights: number;
  occupancy: number;
  capacity: number;
};

export type RoomTypeOccupancy = {
  room_type: string;
  rooms: number;
  booked_nights: number;
  available_nights: number;
  occupancy: number;
};

export type PeakWeek = {
  rank: number;
  week_start: string;
  arrivals: number;
};

export type SparkRun = {
  run_at: string;
  spark_version: string;
  reservations_read: number;
  payments_read: number;
};

export type AnalyticsResponse =
  | { status: "not_ready" }
  | {
      status: "ready";
      year: number;
      years: number[];
      last_run: SparkRun;
      months: MonthMetrics[];
      room_types: RoomTypeOccupancy[];
      peak_weeks: PeakWeek[];
    };
