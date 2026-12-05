-- Identifiant de la session de paiement chez l'agrégateur (SasPay checkout session).
ALTER TABLE "payments" ADD COLUMN "externalId" TEXT;
CREATE UNIQUE INDEX "payments_externalId_key" ON "payments"("externalId");
