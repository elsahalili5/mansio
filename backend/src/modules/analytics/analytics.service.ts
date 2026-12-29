import { prisma } from "@lib/prisma.ts";
import { Prisma } from "@generated/prisma/client.ts";
import type {
  AnalyticsResponse,
  BookingPatternKind,
  CancellationModelResponse,
  CancellationRisk,
  DemandDimension,
  InsightsResponse,
  RiskLevel,
} from "./analytics.types.ts";

const MONTHS_IN_YEAR = 12;
const YEAR_TABLES = [
  "spark_monthly_metrics",
  "spark_room_type_occupancy",
  "spark_peak_weeks",
  "spark_runs",
];
const INSIGHT_TABLES = [
  "spark_guest_groups",
  "spark_service_pairs",
  "spark_service_demand",
  "spark_booking_patterns",
];
const MS_IN_SECOND = 1000;

const RISK_TABLE = "spark_cancellation_risk";
const MODEL_TABLES = [
  "spark_model_report",
  "spark_model_risk_levels",
  "spark_model_factors",
  RISK_TABLE,
];
const RISK_LEVELS: RiskLevel[] = ["high", "medium", "low"];

type MonthRow = {
  month: number;
  revenue: Prisma.Decimal;
  hotel_arrivals: bigint;
  partner_arrivals: bigint;
  booked_nights: bigint;
  occupancy_pct: number;
  capacity_pct: number;
};

type RoomTypeRow = {
  room_type: string;
  rooms: bigint;
  booked_nights: bigint;
  available_nights: bigint;
  occupancy_pct: number;
};

type PeakWeekRow = { week_rank: number; week_start: Date; arrivals: bigint };

// Read as Unix time, so the result does not depend on the time zone of the MySQL server.
type RunRow = {
  run_at_seconds: number | bigint;
  spark_version: string;
  reservations_read: bigint;
  payments_read: bigint;
};

type GuestGroupRow = {
  group_rank: number;
  traits: string;
  guests: bigint;
  stays: number;
  spend_per_night: number;
  avg_nights: number;
  avg_lead_days: number;
  avg_guests: number;
  services_per_stay: number;
  silhouette: number;
};

type ServicePairRow = { service_a: string; service_b: string; stays: bigint; lift: number };

type ServiceDemandRow = {
  dimension: DemandDimension;
  segment: string;
  service: string;
  orders_per_100_stays: number;
};

type BookingPatternRow = {
  pattern: BookingPatternKind;
  label: string;
  bookings: bigint;
  cancelled: bigint;
  cancel_pct: number;
};

type ModelReportRow = {
  train_bookings: number | bigint;
  test_bookings: bigint;
  test_from: Date;
  cancel_pct: number;
  auc: number;
};

type RiskLevelRow = { risk: RiskLevel; bookings: bigint; cancelled: number; cancel_pct: number };

// The Spark job creates these tables, so they are missing until it has run once.
const hasTables = async (tables: string[]) => {
  const [row] = await prisma.$queryRaw<{ found: bigint }[]>`
    SELECT COUNT(*) AS found FROM information_schema.tables
    WHERE table_schema = 'mansio_dw' AND table_name IN (${Prisma.join(tables)})`;
  return Number(row?.found) === tables.length;
};

export const AnalyticsService = {
  getYearAnalytics: async (year: number): Promise<AnalyticsResponse> => {
    if (!(await hasTables(YEAR_TABLES))) return { status: "not_ready" };

    const [years, months, roomTypes, peakWeeks, [lastRun]] = await Promise.all([
      prisma.$queryRaw<{ year: number }[]>`
        SELECT DISTINCT year FROM mansio_dw.spark_monthly_metrics ORDER BY year DESC`,
      prisma.$queryRaw<MonthRow[]>`
        SELECT month, revenue, hotel_arrivals, partner_arrivals, booked_nights, occupancy_pct, capacity_pct
        FROM mansio_dw.spark_monthly_metrics WHERE year = ${year}`,
      prisma.$queryRaw<RoomTypeRow[]>`
        SELECT room_type, rooms, booked_nights, available_nights, occupancy_pct
        FROM mansio_dw.spark_room_type_occupancy WHERE year = ${year}
        ORDER BY occupancy_pct DESC, room_type`,
      prisma.$queryRaw<PeakWeekRow[]>`
        SELECT week_rank, week_start, arrivals
        FROM mansio_dw.spark_peak_weeks WHERE year = ${year} ORDER BY week_rank`,
      prisma.$queryRaw<RunRow[]>`
        SELECT UNIX_TIMESTAMP(run_at) AS run_at_seconds, spark_version, reservations_read, payments_read
        FROM mansio_dw.spark_runs ORDER BY run_at DESC LIMIT 1`,
    ]);
    if (!lastRun) return { status: "not_ready" };

    return {
      status: "ready",
      year,
      years: years.map((row) => row.year),
      last_run: {
        run_at: new Date(Number(lastRun.run_at_seconds) * MS_IN_SECOND).toISOString(),
        spark_version: lastRun.spark_version,
        reservations_read: Number(lastRun.reservations_read),
        payments_read: Number(lastRun.payments_read),
      },
      // Spark only writes months that have data.
      months: Array.from({ length: MONTHS_IN_YEAR }, (_, index) => {
        const row = months.find(({ month }) => month === index + 1);
        return {
          month: index + 1,
          revenue: Number(row?.revenue ?? 0),
          hotel_arrivals: Number(row?.hotel_arrivals ?? 0),
          partner_arrivals: Number(row?.partner_arrivals ?? 0),
          booked_nights: Number(row?.booked_nights ?? 0),
          occupancy: row?.occupancy_pct ?? 0,
          capacity: row?.capacity_pct ?? 0,
        };
      }),
      room_types: roomTypes.map((row) => ({
        room_type: row.room_type,
        rooms: Number(row.rooms),
        booked_nights: Number(row.booked_nights),
        available_nights: Number(row.available_nights),
        occupancy: row.occupancy_pct,
      })),
      peak_weeks: peakWeeks.map((row) => ({
        rank: row.week_rank,
        week_start: row.week_start.toISOString().slice(0, 10),
        arrivals: Number(row.arrivals),
      })),
    };
  },
  getInsights: async (): Promise<InsightsResponse> => {
    if (!(await hasTables(INSIGHT_TABLES))) return { status: "not_ready" };

    const [groups, pairs, demand, patterns] = await Promise.all([
      prisma.$queryRaw<GuestGroupRow[]>`
        SELECT group_rank, traits, guests, stays, spend_per_night, avg_nights, avg_lead_days, avg_guests,
               services_per_stay, silhouette
        FROM mansio_dw.spark_guest_groups ORDER BY group_rank`,
      prisma.$queryRaw<ServicePairRow[]>`
        SELECT service_a, service_b, stays, lift
        FROM mansio_dw.spark_service_pairs ORDER BY lift DESC, stays DESC`,
      prisma.$queryRaw<ServiceDemandRow[]>`
        SELECT dimension, segment, service, orders_per_100_stays
        FROM mansio_dw.spark_service_demand ORDER BY dimension, segment, service`,
      prisma.$queryRaw<BookingPatternRow[]>`
        SELECT pattern, label, bookings, cancelled, cancel_pct
        FROM mansio_dw.spark_booking_patterns ORDER BY pattern, sort_order, bookings DESC`,
    ]);

    return {
      status: "ready",
      silhouette: groups[0]?.silhouette ?? 0,
      guest_groups: groups.map((row) => ({
        rank: row.group_rank,
        traits: row.traits,
        guests: Number(row.guests),
        stays: row.stays,
        spend_per_night: row.spend_per_night,
        nights: row.avg_nights,
        lead_days: row.avg_lead_days,
        party_size: row.avg_guests,
        services_per_stay: row.services_per_stay,
      })),
      service_pairs: pairs.map((row) => ({ ...row, stays: Number(row.stays) })),
      service_demand: demand,
      booking_patterns: patterns.map((row) => ({
        pattern: row.pattern,
        label: row.label,
        bookings: Number(row.bookings),
        cancelled: Number(row.cancelled),
        cancel_rate: row.cancel_pct,
      })),
    };
  },
  getCancellationModel: async (): Promise<CancellationModelResponse> => {
    if (!(await hasTables(MODEL_TABLES))) return { status: "not_ready" };

    const [[report], levels, factors, upcoming] = await Promise.all([
      prisma.$queryRaw<ModelReportRow[]>`
        SELECT train_bookings, test_bookings, test_from, cancel_pct, auc FROM mansio_dw.spark_model_report`,
      prisma.$queryRaw<RiskLevelRow[]>`
        SELECT risk, bookings, cancelled, cancel_pct FROM mansio_dw.spark_model_risk_levels`,
      prisma.$queryRaw<{ factor: string; odds_ratio: number }[]>`
        SELECT factor, odds_ratio FROM mansio_dw.spark_model_factors ORDER BY ABS(LN(odds_ratio)) DESC`,
      prisma.$queryRaw<{ risk: RiskLevel; bookings: bigint }[]>`
        SELECT risk, COUNT(*) AS bookings FROM mansio_dw.spark_cancellation_risk GROUP BY risk`,
    ]);
    if (!report) return { status: "not_ready" };

    return {
      status: "ready",
      train_bookings: Number(report.train_bookings),
      test_bookings: Number(report.test_bookings),
      test_from: report.test_from.toISOString().slice(0, 10),
      cancel_rate: report.cancel_pct,
      auc: report.auc,
      levels: RISK_LEVELS.map((risk) => {
        const level = levels.find((row) => row.risk === risk);
        return {
          risk,
          tested: Number(level?.bookings ?? 0),
          cancelled: Number(level?.cancelled ?? 0),
          cancel_rate: level?.cancel_pct ?? 0,
          upcoming: Number(upcoming.find((row) => row.risk === risk)?.bookings ?? 0),
        };
      }),
      factors,
    };
  },

  // Empty until the Spark job has run: the reservations page then shows no risk.
  getCancellationRisks: async (): Promise<CancellationRisk[]> => {
    if (!(await hasTables([RISK_TABLE]))) return [];

    return prisma.$queryRaw<CancellationRisk[]>`
      SELECT reservation_id, cancel_probability, risk FROM mansio_dw.spark_cancellation_risk`;
  },
};
