-- Envoi WhatsApp automatique (Evolution API) : rappels et journal des envois.
ALTER TABLE "events" ADD COLUMN "autoReminders" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "message_logs" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "guestId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "message_logs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "message_logs_guestId_kind_key" ON "message_logs"("guestId", "kind");
CREATE INDEX "message_logs_eventId_createdAt_idx" ON "message_logs"("eventId", "createdAt");
ALTER TABLE "message_logs" ADD CONSTRAINT "message_logs_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "message_logs" ADD CONSTRAINT "message_logs_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Comme les autres tables : RLS active, aucun accès direct depuis le navigateur.
ALTER TABLE "message_logs" ENABLE ROW LEVEL SECURITY;
