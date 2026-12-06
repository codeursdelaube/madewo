"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MANAGERS, isUuid, requireEventRole } from "@/lib/auth";
import { VENDOR_KINDS } from "@/lib/checklist";
import { db } from "@/lib/db";
import { planAllows } from "@/lib/plan-features";

export type OrgState = { error?: string; ok?: boolean } | undefined;

const money = z.coerce
  .number({ message: "Montant invalide" })
  .int("Montant en FCFA entiers")
  .min(0, "Montant invalide")
  .max(1_000_000_000, "Montant trop élevé");

/** Gestionnaire de l'événement, forfait Standard ou Premium. */
async function guard(eventId: string) {
  await requireEventRole(eventId, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { plan: true },
  });
  if (!planAllows(event.plan, "organisation"))
    throw new Error("Fonction réservée aux forfaits Standard et Premium.");
}

function done(eventId: string): OrgState {
  revalidatePath(`/evenements/${eventId}/organisation`);
  return { ok: true };
}

/* ── Checklist ─────────────────────────────────────────────────────────── */

export async function toggleTask(eventId: string, taskId: string) {
  await guard(eventId);
  if (!isUuid(taskId)) return;
  const task = await db.checklistTask.findFirst({
    where: { id: taskId, eventId },
    select: { done: true },
  });
  if (!task) return;
  await db.checklistTask.updateMany({
    where: { id: taskId, eventId },
    data: { done: !task.done },
  });
  revalidatePath(`/evenements/${eventId}/organisation`);
}

const taskSchema = z.object({
  label: z.string().trim().min(2, "Intitulé trop court").max(140),
  offset: z.coerce.number().int().min(-730).max(60),
});

export async function addTask(
  eventId: string,
  _prev: OrgState,
  formData: FormData,
): Promise<OrgState> {
  await guard(eventId);
  const parsed = taskSchema.safeParse({
    label: formData.get("label"),
    offset: formData.get("offset"),
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Tâche invalide." };
  await db.checklistTask.create({
    data: {
      eventId,
      label: parsed.data.label,
      dueOffsetDays: parsed.data.offset,
    },
  });
  return done(eventId);
}

export async function deleteTask(eventId: string, taskId: string) {
  await guard(eventId);
  if (!isUuid(taskId)) return;
  await db.checklistTask.deleteMany({ where: { id: taskId, eventId } });
  revalidatePath(`/evenements/${eventId}/organisation`);
}

/* ── Budget ────────────────────────────────────────────────────────────── */

const budgetSchema = z.object({
  label: z.string().trim().min(2, "Intitulé trop court").max(80),
  planned: money,
  spent: money,
  vendorId: z.union([z.uuid(), z.literal("")]).optional(),
});

export async function saveBudgetItem(
  eventId: string,
  itemId: string | null,
  _prev: OrgState,
  formData: FormData,
): Promise<OrgState> {
  await guard(eventId);
  const parsed = budgetSchema.safeParse({
    label: formData.get("label"),
    planned: formData.get("planned") || 0,
    spent: formData.get("spent") || 0,
    vendorId: formData.get("vendorId") ?? "",
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Ligne invalide." };
  const vendorId = parsed.data.vendorId || null;
  if (
    vendorId &&
    !(await db.vendor.count({ where: { id: vendorId, eventId } }))
  )
    return { error: "Prestataire inconnu." };
  const data = {
    label: parsed.data.label,
    planned: parsed.data.planned,
    spent: parsed.data.spent,
    vendorId,
  };
  if (itemId) {
    if (!isUuid(itemId)) return { error: "Ligne inconnue." };
    await db.budgetItem.updateMany({ where: { id: itemId, eventId }, data });
  } else {
    await db.budgetItem.create({ data: { ...data, eventId } });
  }
  return done(eventId);
}

export async function deleteBudgetItem(eventId: string, itemId: string) {
  await guard(eventId);
  if (!isUuid(itemId)) return;
  await db.budgetItem.deleteMany({ where: { id: itemId, eventId } });
  revalidatePath(`/evenements/${eventId}/organisation`);
}

/* ── Prestataires ──────────────────────────────────────────────────────── */

const vendorSchema = z.object({
  kind: z.enum(VENDOR_KINDS),
  name: z.string().trim().min(2, "Nom trop court").max(80),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+0-9 ()-]*$/, "Numéro invalide")
    .optional(),
  deposit: money,
  total: money,
});

export async function saveVendor(
  eventId: string,
  vendorId: string | null,
  _prev: OrgState,
  formData: FormData,
): Promise<OrgState> {
  await guard(eventId);
  const parsed = vendorSchema.safeParse({
    kind: formData.get("kind"),
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    deposit: formData.get("deposit") || 0,
    total: formData.get("total") || 0,
  });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Prestataire invalide.",
    };
  if (parsed.data.deposit > parsed.data.total && parsed.data.total > 0)
    return { error: "L'acompte dépasse le montant total." };
  const data = { ...parsed.data, phone: parsed.data.phone || null };
  if (vendorId) {
    if (!isUuid(vendorId)) return { error: "Prestataire inconnu." };
    await db.vendor.updateMany({ where: { id: vendorId, eventId }, data });
  } else {
    await db.vendor.create({ data: { ...data, eventId } });
  }
  return done(eventId);
}

export async function deleteVendor(eventId: string, vendorId: string) {
  await guard(eventId);
  if (!isUuid(vendorId)) return;
  await db.vendor.deleteMany({ where: { id: vendorId, eventId } });
  revalidatePath(`/evenements/${eventId}/organisation`);
}
