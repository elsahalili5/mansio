import { prisma } from "@lib/prisma.ts";
import type { Prisma } from "@generated/prisma/client.ts";
import type { AnalyticsResponse } from "./analytics.types.ts";

const MONTHS_IN_YEAR = 12;
const SPARK_TABLE_COUNT = 4;
const MS_IN_SECOND = 1000;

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

// The Spark job creates these tables, so they are missing until it has run once.
const hasSparkResults = async () => {
  const [row] = await prisma.$queryRaw<{ found: bigint }[]>`
    SELECT COUNT(*) AS found FROM information_schema.tables
    WHERE table_schema = 'mansio_dw' AND table_name IN
      ('spark_monthly_metrics', 'spark_room_type_occupancy', 'spark_peak_weeks', 'spark_runs')`;
  return Number(row?.found) === SPARK_TABLE_COUNT;
};

export const AnalyticsService = {
  getYearAnalytics: async (year: number): Promise<AnalyticsResponse> => {
    if (!(await hasSparkResults())) return { status: "not_ready" };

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
};
