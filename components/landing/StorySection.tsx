import QRCode from "qrcode";
import type { Dictionary } from "@/lib/i18n";
import { StoryScroll } from "./StoryScroll";

/** Section serveur qui génère le QR de démonstration et rend le storytelling au scroll. */
export async function StorySection({
  story,
  card,
}: {
  story: Dictionary["story"];
  card: Dictionary["card"];
}) {
  const qrSvg = await QRCode.toString("MDW1.demo.k9x2.1.Q7fA2mXbT0cRk", {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 0,
    color: { dark: "#2B1A1D", light: "#FFFFFF" },
  });

  return <StoryScroll story={story} card={card} qrSvg={qrSvg} />;
}
