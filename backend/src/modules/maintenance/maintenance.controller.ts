import type { Response } from "express";
import { handleError } from "@lib/http-error.ts";
import type { AuthRequest, TypedRequest } from "@lib/types.ts";
import { MaintenanceService } from "./maintenance.service.ts";
import type {
  AssignMaintenanceRequestInput,
  CreateMaintenanceRequestInput,
  MaintenanceIdParam,
  UpdateMaintenanceStatusInput,
} from "./maintenance.types.ts";

export const MaintenanceController = {
  getAll: async (_req: AuthRequest, res: Response) => {
    try {
      const data = await MaintenanceService.getAll();
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch maintenance requests" });
    }
  },

  create: async (
    req: AuthRequest & TypedRequest<CreateMaintenanceRequestInput>,
    res: Response,
  ) => {
    try {
      const data = await MaintenanceService.create({
        data: req.body,
        reportedById: req.user!.id,
      });
      return res.status(201).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to create maintenance request" });
    }
  },

  updateStatus: async (
    req: AuthRequest & TypedRequest<UpdateMaintenanceStatusInput, MaintenanceIdParam>,
    res: Response,
  ) => {
    try {
      const data = await MaintenanceService.updateStatus({
        id: Number(req.params.id),
        data: req.body,
        user: req.user!,
      });
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to update maintenance request" });
    }
  },

  assign: async (
    req: TypedRequest<AssignMaintenanceRequestInput, MaintenanceIdParam>,
    res: Response,
  ) => {
    try {
      const data = await MaintenanceService.assign({
        id: Number(req.params.id),
        data: req.body,
      });
      return res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to assign maintenance request" });
    }
  },

  delete: async (req: TypedRequest<unknown, MaintenanceIdParam>, res: Response) => {
    try {
      await MaintenanceService.delete(Number(req.params.id));
      return res.status(204).send();
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to delete maintenance request" });
    }
  },
};
