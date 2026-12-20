import { Response } from "express";
import { TypedRequest } from "@lib/types.ts";
import { handleError } from "@lib/http-error.ts";
import { PaymentService } from "./payment.service.ts";
import { PaymentIdParam } from "./payment.types.ts";

export const PaymentController = {
  getPaymentById: async (
    req: TypedRequest<unknown, PaymentIdParam>,
    res: Response,
  ) => {
    try {
      const id = Number(req.params.id);
      const payment = await PaymentService.getPaymentById(id);
      return res.status(200).json({ data: payment });
    } catch (error) {
      return handleError({ res, error, fallbackMessage: "Failed to fetch payment" });
    }
  },
};
