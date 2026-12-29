import { prisma } from "@lib/prisma.ts";
import { HttpError } from "@lib/http-error.ts";
import type { CreatePaymentTxParams } from "./payment.types.ts";
import { PaymentStatus } from "@generated/prisma/enums.ts";

const ERRORS = {
  NOT_FOUND: new HttpError({ status: 404, message: "Payment not found" }),
};

export const PaymentService = {
  createPaymentInTx: async ({
    tx,
    invoice_id,
    amount,
    method,
    stripe_payment_intent_id,
  }: CreatePaymentTxParams) => {
    return tx.payment.create({
      data: {
        invoice_id,
        amount,
        method,
        status: PaymentStatus.COMPLETED,
        stripe_payment_intent_id,
        paid_at: new Date(),
      },
    });
  },

  getPaymentById: async (id: number) => {
    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) throw ERRORS.NOT_FOUND;
    return payment;
  },
};
