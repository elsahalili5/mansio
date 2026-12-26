import { prisma } from "@lib/prisma.ts";
import {
  PaymentStatus,
  ReservationStatus,
  ServiceOrderStatus,
} from "@generated/prisma/enums.ts";
import type { ServiceReport, YearReportResponse } from "./reports.types.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS_IN_YEAR = 12;
const TOP_SERVICES_LIMIT = 5;

const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

const toDay = (date: Date) => Math.floor(date.getTime() / DAY_MS);

const getOccupancy = ({ nights, capacity }: { nights: number; capacity: number }) =>
  capacity === 0 ? 0 : Math.round((nights / capacity) * 1000) / 10;

export const ReportsService = {
  getYearReport: async (year: number): Promise<YearReportResponse> => {
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const [payments, reservations, totalRooms, orders] = await Promise.all([
      prisma.payment.findMany({
        where: { status: PaymentStatus.COMPLETED, paid_at: { gte: start, lt: end } },
        select: { amount: true, paid_at: true },
      }),
      prisma.reservation.findMany({
        where: {
          status: { notIn: [ReservationStatus.CANCELLED, ReservationStatus.NO_SHOW] },
          check_in_date: { lt: end },
          check_out_date: { gt: start },
        },
        select: { check_in_date: true, check_out_date: true },
      }),
      prisma.room.count(),
      prisma.serviceOrders.findMany({
        where: {
          status: ServiceOrderStatus.DELIVERED,
          ordered_at: { gte: start, lt: end },
        },
        select: {
          quantity: true,
          unit_price: true,
          service: { select: { id: true, name: true } },
        },
      }),
    ]);

    const months = Array.from({ length: MONTHS_IN_YEAR }, (_, index) => {
      const firstDay = toDay(new Date(Date.UTC(year, index, 1)));
      const nextMonth = toDay(new Date(Date.UTC(year, index + 1, 1)));

      const revenue = payments
        .filter((payment) => payment.paid_at.getUTCMonth() === index)
        .reduce((sum, payment) => sum + Number(payment.amount), 0);

      // A stay over two months counts each night in the month it falls in.
      const bookedNights = reservations.reduce((sum, reservation) => {
        const from = Math.max(toDay(reservation.check_in_date), firstDay);
        const to = Math.min(toDay(reservation.check_out_date), nextMonth);
        return sum + Math.max(0, to - from);
      }, 0);

      return {
        month: index + 1,
        revenue: roundMoney(revenue),
        booked_nights: bookedNights,
        occupancy: getOccupancy({
          nights: bookedNights,
          capacity: totalRooms * (nextMonth - firstDay),
        }),
      };
    });

    const services = new Map<number, ServiceReport>();
    for (const { service, quantity, unit_price } of orders) {
      const current = services.get(service.id) ?? { ...service, quantity: 0, revenue: 0 };
      services.set(service.id, {
        ...current,
        quantity: current.quantity + quantity,
        revenue: roundMoney(current.revenue + quantity * Number(unit_price)),
      });
    }

    const totalBookedNights = months.reduce((sum, month) => sum + month.booked_nights, 0);

    return {
      year,
      total_revenue: roundMoney(months.reduce((sum, month) => sum + month.revenue, 0)),
      total_reservations: reservations.length,
      total_booked_nights: totalBookedNights,
      average_occupancy: getOccupancy({
        nights: totalBookedNights,
        capacity: totalRooms * (toDay(end) - toDay(start)),
      }),
      months,
      top_services: [...services.values()]
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, TOP_SERVICES_LIMIT),
    };
  },
};
