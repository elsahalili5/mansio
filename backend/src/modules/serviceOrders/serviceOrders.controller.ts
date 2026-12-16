import { Response } from "express";
import { AuthRequest, TypedRequest } from "@lib/types.ts";

import { ServiceOrderService } from "./serviceOrders.service.ts";
import {
  CreateServiceOrderInput,
  CancelServiceOrderInput,
  ServiceOrderIdParam,
} from "./serviceOrders.types.ts";

export const ServiceOrderController = {
  createServiceOrder: async (
    req: TypedRequest<CreateServiceOrderInput>,
    res: Response,
  ) => {
    try {
      const data = await ServiceOrderService.createServiceOrder(req.body);
      res.status(201).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res.status(500).json({ error: "Failed to create service order" });
    }
  },

  cancelServiceOrder: async (
    req: TypedRequest<CancelServiceOrderInput, ServiceOrderIdParam>,
    res: Response,
  ) => {
    try {
      const { id } = req.params;
      const data = await ServiceOrderService.cancelServiceOrder(id, req.body);
      res.status(200).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res.status(500).json({ error: "Failed to cancel service order" });
    }
  },

  markAsDelivered: async (
    req: TypedRequest<never, ServiceOrderIdParam>,
    res: Response,
  ) => {
    try {
      const { id } = req.params;
      const data = await ServiceOrderService.markAsDelivered(id);
      res.status(200).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res
        .status(500)
        .json({ error: "Failed to mark service order as delivered" });
    }
  },

  getById: async (
    req: TypedRequest<never, ServiceOrderIdParam>,
    res: Response,
  ) => {
    try {
      const { id } = req.params;
      const data = await ServiceOrderService.getServiceOrderById(id);
      res.status(200).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res.status(500).json({ error: "Failed to fetch service order" });
    }
  },

  getAll: async (req: AuthRequest, res: Response) => {
    try {
      const data = await ServiceOrderService.getAllServiceOrders();
      res.status(200).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res.status(500).json({ error: "Failed to fetch service orders" });
    }
  },

  getByReservation: async (req: AuthRequest, res: Response) => {
    try {
      const reservation_id = Number(req.params.reservation_id);
      const data =
        await ServiceOrderService.getServiceOrdersByReservation(reservation_id);
      res.status(200).json({ data });
    } catch (error: any) {
      if (error.status)
        return res.status(error.status).json({ error: error.message });
      res.status(500).json({ error: "Failed to fetch service orders" });
    }
  },
};
