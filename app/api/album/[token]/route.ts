import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { loadGuestByToken } from "@/lib/guest-page";
import { IMAGE_EXT, sniffImage } from "@/lib/image-sniff";
import { planAllows } from "@/lib/plan-features";
import { uploadFile } from "@/lib/storage";

/** Photos par invité (limite contre l'abus) et taille maximale après réduction côté navigateur. */
const MAX_PER_GUEST = 30;
const MAX_BYTES = 4 * 1024 * 1024;

/** Dépôt d'une photo dans l'album partagé, par le lien personnel de l'invité (Premium). */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/album/[token]">,
) {
  const { token } = await ctx.params;
  const data = await loadGuestByToken(token);
  if (!data || !planAllows(data.event.plan, "souvenirs"))
    return Response.json({ error: "not_found" }, { status: 404 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES)
    return Response.json({ error: "invalid_file" }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return Response.json({ error: "invalid_file" }, { status: 400 });

  const count = await db.albumPhoto.count({
    where: { eventId: data.event.id, guestId: data.guest.id },
  });
  if (count >= MAX_PER_GUEST)
    return Response.json({ error: "limit" }, { status: 429 });

  const path = `${data.event.id}/${data.guest.id}/${randomUUID()}.${IMAGE_EXT[mime]}`;
  await uploadFile("album", path, bytes, mime);
  await db.albumPhoto.create({
    data: { eventId: data.event.id, guestId: data.guest.id, url: path },
  });
  return Response.json({ ok: true });
}
