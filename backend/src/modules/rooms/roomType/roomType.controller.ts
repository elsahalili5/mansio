import { Request, Response } from "express";
import { RoomTypeService } from "./roomType.service.ts";
import { CreateRoomTypeInput, UpdateRoomTypeInput, RoomTypeIdParam } from "./roomType.types.ts";
import { TypedRequest } from "@lib/types.ts";
import { handleError } from "@lib/http-error.ts";

export const RoomTypeController = {
  getAll: async (_req: Request, res: Response) => {
    try {
      const data = await RoomTypeService.getAll();
      const count = data.length;
      res.status(200).json({ count, data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch room types" });
    }
  },

  getById: async (req: TypedRequest<unknown, RoomTypeIdParam>, res: Response) => {
    try {
      const id = Number(req.params.id);
      const data = await RoomTypeService.getById(id);
      res.status(200).json({ data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch room type" });
    }
  },

  create: async (req: TypedRequest<CreateRoomTypeInput>, res: Response) => {
    try {
      const data = await RoomTypeService.create(req.body);
      res.status(201).json({ message: "Room Type created successfully", data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to create room type" });
    }
  },

  update: async (
    req: TypedRequest<UpdateRoomTypeInput, RoomTypeIdParam>,
    res: Response,
  ) => {
    try {
      const id = Number(req.params.id);
      const data = await RoomTypeService.update(id, req.body);
      res.status(200).json({ message: "Room Type updated successfully", data });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to update room type" });
    }
  },

  delete: async (req: TypedRequest<unknown, RoomTypeIdParam>, res: Response) => {
    try {
      const id = Number(req.params.id);
      await RoomTypeService.delete(id);
      res.status(200).json({ message: "Room Type deleted successfully" });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to delete room type" });
    }
  },
};
