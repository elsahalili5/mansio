import { ServiceOrderStatus } from "../../backend/src/generated/prisma/enums.ts"
export { ServiceOrderStatus }

export { createServiceOrderSchema } from "../../backend/src/modules/serviceOrders/serviceOrders.schema.ts"


export type ServiceOrderResponse = {
  id: number
  reservation_id: number
  service_id: number
  quantity: number
  unit_price: string | number
  notes: string | null
  status: ServiceOrderStatus
  ordered_at: string
  ordered_by_guest: boolean
  service: {
    id: number
    name: string
    description: string | null
    price: string | number
    category: {
      name: string
    }
  }
  invoice_item: {
    id: number
    description: string
    quantity: number
    unit_price: string | number
    total: string | number
  } | null
}

export type CreateServiceOrderInput = {
  service_id: number
  quantity: number
  notes?: string
  reservation_id: number
}

export type CancelServiceOrderInput = {
  reason?: string
}