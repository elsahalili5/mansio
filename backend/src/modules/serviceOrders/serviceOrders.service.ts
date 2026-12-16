import { prisma } from "@lib/prisma.ts";
import { serviceOrderSelect } from "@lib/constants.ts";
import {
  CreateServiceOrderInput,
  CancelServiceOrderInput,
} from "./serviceOrders.types.ts";
import {
  ServiceOrderStatus,
  ReservationStatus,
} from "@generated/prisma/enums.ts";

const ERRORS = {
  SERVICE_NOT_FOUND: { status: 404, message: "Service not found" },
  RESERVATION_NOT_FOUND: { status: 404, message: "Reservation not found" },
  SERVICE_ORDER_NOT_FOUND: { status: 404, message: "Service order not found" },
  SERVICE_INACTIVE: { status: 400, message: "Service is not available" },
  INVALID_RESERVATION_STATUS: {
    status: 400,
    message: "Services can only be added to checked-in reservations",
  },
  INVALID_STATUS_TRANSITION: (from: string, to: string) => ({
    status: 400,
    message: `Cannot change status from ${from} to ${to}`,
  }),
  INVOICE_NOT_FOUND: {
    status: 404,
    message: "Invoice not found for this reservation",
  },
  SERVICE_UNAVAILABLE_NOW: (from: string, until: string) => ({
    status: 400,
    message: `This service is only available between ${from} and ${until}`,
  }),
};

export const ServiceOrderService = {
  createServiceOrder: async (input: CreateServiceOrderInput) => {
    const { service_id, quantity, notes, reservation_id } = input;

    return await prisma.$transaction(async (tx) => {
      const service = await tx.extraService.findUnique({
        where: { id: service_id },
      });
      if (!service) throw ERRORS.SERVICE_NOT_FOUND;
      if (!service.is_active) throw ERRORS.SERVICE_INACTIVE;

      if (
        !service.is_available_24h &&
        service.available_from &&
        service.available_until
      ) {
        const toMinutes = (t: string) =>
          t
            .split(":")
            .map(Number)
            .reduce((h, m) => h * 60 + m);
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        if (
          currentMinutes < toMinutes(service.available_from) ||
          currentMinutes > toMinutes(service.available_until)
        ) {
          throw ERRORS.SERVICE_UNAVAILABLE_NOW(
            service.available_from,
            service.available_until,
          );
        }
      }

      const reservation = await tx.reservation.findUnique({
        where: { id: reservation_id },
      });
      if (!reservation) throw ERRORS.RESERVATION_NOT_FOUND;
      if (reservation.status !== ReservationStatus.CHECKED_IN) {
        throw ERRORS.INVALID_RESERVATION_STATUS;
      }

      return tx.serviceOrders.create({
        data: {
          reservation_id,
          service_id,
          quantity,
          unit_price: service.price,
          notes,
          status: ServiceOrderStatus.IN_PROGRESS,
          ordered_at: new Date(),
          ordered_by_guest: false,
        },
        select: serviceOrderSelect,
      });
    });
  },

  cancelServiceOrder: async (
    service_order_id: number,
    input: CancelServiceOrderInput,
  ) => {
    const serviceOrder = await prisma.serviceOrders.findUnique({
      where: { id: service_order_id },
    });
    if (!serviceOrder) throw ERRORS.SERVICE_ORDER_NOT_FOUND;

    if (serviceOrder.status !== ServiceOrderStatus.IN_PROGRESS) {
      throw ERRORS.INVALID_STATUS_TRANSITION(
        serviceOrder.status,
        ServiceOrderStatus.CANCELLED,
      );
    }

    return prisma.serviceOrders.update({
      where: { id: service_order_id },
      data: {
        status: ServiceOrderStatus.CANCELLED,
        notes: input.reason
          ? `${serviceOrder.notes || ""}\n[CANCELLED]: ${input.reason}`
          : serviceOrder.notes,
      },
      select: serviceOrderSelect,
    });
  },

  markAsDelivered: async (service_order_id: number) => {
    return await prisma.$transaction(async (tx) => {
      const serviceOrder = await tx.serviceOrders.findUnique({
        where: { id: service_order_id },
        include: { service: true },
      });
      if (!serviceOrder) throw ERRORS.SERVICE_ORDER_NOT_FOUND;
      if (serviceOrder.status !== ServiceOrderStatus.IN_PROGRESS) {
        throw ERRORS.INVALID_STATUS_TRANSITION(
          serviceOrder.status,
          ServiceOrderStatus.DELIVERED,
        );
      }

      const invoice = await tx.invoice.findUnique({
        where: { reservation_id: serviceOrder.reservation_id },
      });
      if (!invoice) throw ERRORS.INVOICE_NOT_FOUND;

      const itemTotal = serviceOrder.quantity * Number(serviceOrder.unit_price);

      await tx.invoiceItem.create({
        data: {
          invoice_id: invoice.id,
          order_id: service_order_id,
          description: serviceOrder.service.name,
          quantity: serviceOrder.quantity,
          unit_price: serviceOrder.unit_price,
          total: itemTotal,
        },
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { total: { increment: itemTotal } },
      });

      return tx.serviceOrders.update({
        where: { id: service_order_id },
        data: { status: ServiceOrderStatus.DELIVERED },
        select: serviceOrderSelect,
      });
    });
  },

  getServiceOrderById: async (id: number) => {
    const serviceOrder = await prisma.serviceOrders.findUnique({
      where: { id },
      select: serviceOrderSelect,
    });
    if (!serviceOrder) throw ERRORS.SERVICE_ORDER_NOT_FOUND;
    return serviceOrder;
  },

  getAllServiceOrders: async () => {
    return prisma.serviceOrders.findMany({
      select: serviceOrderSelect,
      orderBy: { ordered_at: "desc" },
    });
  },

  getServiceOrdersByReservation: async (reservation_id: number) => {
    return prisma.serviceOrders.findMany({
      where: { reservation_id },
      select: serviceOrderSelect,
      orderBy: { ordered_at: "desc" },
    });
  },
};
