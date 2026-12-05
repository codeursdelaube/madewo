import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import { CardArtwork, SATORI_FONTS } from "@/components/card/CardArtwork";
import { dataUri } from "@/lib/storage";
import {
  CARD_FORMATS,
  getTemplate,
  type CardFormat,
  type CardTexts,
} from "./templates";

const dir = path.join(process.cwd(), "assets", "fonts");
let fontsPromise: Promise<
  {
    name: string;
    data: Buffer;
    weight: 500 | 600 | 700;
    style: "normal" | "italic";
  }[]
> | null = null;

function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(path.join(dir, "Manrope-Medium.ttf")).then((data) => ({
      name: "Manrope",
      data,
      weight: 500 as const,
      style: "normal" as const,
    })),
    readFile(path.join(dir, "Manrope-Bold.ttf")).then((data) => ({
      name: "Manrope",
      data,
      weight: 700 as const,
      style: "normal" as const,
    })),
    readFile(path.join(dir, "CormorantGaramond-SemiBold.ttf")).then((data) => ({
      name: "Cormorant",
      data,
      weight: 600 as const,
      style: "normal" as const,
    })),
    readFile(path.join(dir, "CormorantGaramond-MediumItalic.ttf")).then(
      (data) => ({
        name: "Cormorant",
        data,
        weight: 500 as const,
        style: "italic" as const,
      }),
    ),
    readFile(path.join(dir, "GreatVibes-Regular.ttf")).then((data) => ({
      name: "GreatVibes",
      data,
      weight: 600 as const,
      style: "normal" as const,
    })),
  ]);
  return fontsPromise;
}

export type RenderableCard = {
  templateKey: string;
  texts: CardTexts;
  portraitUrl: string | null;
};

export async function renderCardPng(
  card: RenderableCard,
  format: Exclude<CardFormat, never>,
) {
  const { w, h } = CARD_FORMATS[format];
  const portrait = card.portraitUrl
    ? await dataUri("cartes", card.portraitUrl)
    : null;
  const res = new ImageResponse(
    <CardArtwork
      template={getTemplate(card.templateKey)}
      texts={card.texts}
      portrait={portrait}
      format={format}
      fonts={SATORI_FONTS}
    />,
    {
      width: w,
      height: h,
      fonts: await loadFonts(),
    },
  );
  return new Uint8Array(await res.arrayBuffer());
}

/** PDF A5 (148 × 210 mm) contenant le rendu haute définition. */
export async function renderCardPdf(card: RenderableCard) {
  const png = await renderCardPng(card, "a5");
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${card.texts.one} & ${card.texts.two}`);
  pdf.setCreator("Madéwo");
  const page = pdf.addPage([419.53, 595.28]);
  const img = await pdf.embedPng(png);
  page.drawImage(img, { x: 0, y: 0, width: 419.53, height: 595.28 });
  return pdf.save();
}
