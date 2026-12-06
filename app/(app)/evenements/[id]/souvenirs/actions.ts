"use server";

import { revalidatePath } from "next/cache";
import { MANAGERS, isUuid, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { planAllows } from "@/lib/plan-features";
import { removeFiles } from "@/lib/storage";

async function guard(eventId: string) {
  await requireEventRole(eventId, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { plan: true },
  });
  if (!planAllows(event.plan, "souvenirs"))
    throw new Error("Réservé au forfait Premium.");
}

function refresh(eventId: string) {
  revalidatePath(`/evenements/${eventId}/souvenirs`);
}

/** Masquer ou réafficher un vœu sur le mur (modération). */
export async function toggleWish(eventId: string, wishId: string) {
  await guard(eventId);
  if (!isUuid(wishId)) return;
  const wish = await db.wish.findFirst({
    where: { id: wishId, eventId },
    select: { approved: true },
  });
  if (!wish) return;
  await db.wish.updateMany({
    where: { id: wishId, eventId },
    data: { approved: !wish.approved },
  });
  refresh(eventId);
}

export async function deleteWish(eventId: string, wishId: string) {
  await guard(eventId);
  if (!isUuid(wishId)) return;
  await db.wish.deleteMany({ where: { id: wishId, eventId } });
  refresh(eventId);
}

export async function deletePhoto(eventId: string, photoId: string) {
  await guard(eventId);
  if (!isUuid(photoId)) return;
  const photo = await db.albumPhoto.findFirst({
    where: { id: photoId, eventId },
    select: { url: true },
  });
  if (!photo) return;
  await db.albumPhoto.deleteMany({ where: { id: photoId, eventId } });
  await removeFiles("album", [photo.url]).catch(() => undefined);
  refresh(eventId);
}
