-- CreateIndex
CREATE UNIQUE INDEX `Payment_stripe_payment_intent_id_key` ON `Payment`(`stripe_payment_intent_id`);
