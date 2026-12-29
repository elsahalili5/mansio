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

export type GuestGroup = {
  rank: number;
  traits: string;
  guests: number;
  stays: number;
  spend_per_night: number;
  nights: number;
  lead_days: number;
  party_size: number;
  services_per_stay: number;
};

export type ServicePair = {
  service_a: string;
  service_b: string;
  stays: number;
  lift: number;
};

export type DemandDimension = "season" | "room_type" | "country";

export type ServiceDemand = {
  dimension: DemandDimension;
  segment: string;
  service: string;
  orders_per_100_stays: number;
};

export type BookingPatternKind = "lead_time" | "stay_length" | "country";

export type BookingPattern = {
  pattern: BookingPatternKind;
  label: string;
  bookings: number;
  cancelled: number;
  cancel_rate: number;
};

export type InsightsResponse =
  | { status: "not_ready" }
  | {
      status: "ready";
      silhouette: number;
      guest_groups: GuestGroup[];
      service_pairs: ServicePair[];
      service_demand: ServiceDemand[];
      booking_patterns: BookingPattern[];
    };

export type RiskLevel = "low" | "medium" | "high";

export type CancellationRisk = {
  reservation_id: number;
  cancel_probability: number;
  risk: RiskLevel;
};

export type RiskLevelResult = {
  risk: RiskLevel;
  tested: number;
  cancelled: number;
  cancel_rate: number;
  upcoming: number;
};

export type CancellationModelResponse =
  | { status: "not_ready" }
  | {
      status: "ready";
      train_bookings: number;
      test_bookings: number;
      test_from: string;
      cancel_rate: number;
      auc: number;
      levels: RiskLevelResult[];
      factors: { factor: string; odds_ratio: number }[];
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
