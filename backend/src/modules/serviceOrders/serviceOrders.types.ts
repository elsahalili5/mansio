import { z } from "zod";
import {
  createServiceOrderSchema,
  cancelServiceOrderSchema,
  serviceOrderIdParamSchema,
} from "./serviceOrders.schema.ts";

export type CreateServiceOrderInput = z.infer<typeof createServiceOrderSchema>;
export type CancelServiceOrderInput = z.infer<typeof cancelServiceOrderSchema>;
export type ServiceOrderIdParam = z.infer<typeof serviceOrderIdParamSchema>;
