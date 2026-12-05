import QRCode from "qrcode";
import { loadGuestByToken } from "@/lib/guest-page";
import { guestQrValue } from "@/lib/qr/server";

/** QR personnel en PNG (à garder dans la galerie du téléphone). */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/i/[token]/qr">,
) {
  const { token } = await ctx.params;
  const data = await loadGuestByToken(token);
  if (!data || data.guest.rsvp !== "YES")
    return new Response("Introuvable", { status: 404 });
  const value = await guestQrValue(data.event, data.guest.shortCode);
  const png = await QRCode.toBuffer(value, {
    errorCorrectionLevel: "H",
    margin: 3,
    width: 900,
    color: { dark: "#2B1A1D", light: "#FFFFFF" },
  });
  return new Response(new Uint8Array(png), {
    headers: {
      "content-type": "image/png",
      "content-disposition": `attachment; filename="qr-${data.guest.shortCode}.png"`,
      "cache-control": "private, no-store",
    },
  });
}
