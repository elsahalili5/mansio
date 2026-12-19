import { prisma } from "@lib/prisma.ts";
import { HttpError } from "@lib/http-error.ts";
import {
  CreateExtraServiceInput,
  UpdateExtraServiceInput,
} from "./extraService.types.ts";

const EXTRA_SERVICE_ERRORS = {
  NOT_FOUND: new HttpError({ status: 404, message: "Extra service not found" }),
  CATEGORY_NOT_FOUND: new HttpError({
    status: 404,
    message: "Service category not found",
  }),
  HAS_ORDERS: new HttpError({
    status: 409,
    message: "Cannot delete service. It has existing orders. Deactivate it instead.",
  }),
};

const categoryInclude = {
  category: {
    select: { id: true, name: true },
  },
};

export const ExtraServiceService = {
  getAllExtraServices: async () => {
    return prisma.extraService.findMany({
      include: categoryInclude,
      orderBy: { name: "asc" },
    });
  },

  getExtraServiceById: async (id: number) => {
    const service = await prisma.extraService.findUnique({
      where: { id },
      include: categoryInclude,
    });

    if (!service) throw EXTRA_SERVICE_ERRORS.NOT_FOUND;

    return service;
  },

  createExtraService: async (data: CreateExtraServiceInput) => {
    const category = await prisma.serviceCategory.findUnique({
      where: { id: data.category_id },
    });

    if (!category) throw EXTRA_SERVICE_ERRORS.CATEGORY_NOT_FOUND;

    return prisma.extraService.create({
      data,
      include: categoryInclude,
    });
  },

  updateExtraService: async (id: number, data: UpdateExtraServiceInput) => {
    const service = await prisma.extraService.findUnique({ where: { id } });

    if (!service) throw EXTRA_SERVICE_ERRORS.NOT_FOUND;

    if (data.category_id) {
      const category = await prisma.serviceCategory.findUnique({
        where: { id: data.category_id },
      });
      if (!category) throw EXTRA_SERVICE_ERRORS.CATEGORY_NOT_FOUND;
    }

    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined),
    );

    return prisma.extraService.update({
      where: { id },
      data: cleanData,
      include: categoryInclude,
    });
  },

  deleteExtraService: async (id: number) => {
    const service = await prisma.extraService.findUnique({ where: { id } });
    if (!service) throw EXTRA_SERVICE_ERRORS.NOT_FOUND;

    const orderCount = await prisma.serviceOrders.count({
      where: { service_id: id },
    });
    if (orderCount > 0) throw EXTRA_SERVICE_ERRORS.HAS_ORDERS;

    await prisma.extraService.delete({ where: { id } });
  },
};
