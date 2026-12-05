/**
 * Rendu d'une carte à partir d'un template JSON. Compatible Satori (next/og) : styles en ligne,
 * flexbox explicite, tailles en pixels. Le MÊME composant sert à l'aperçu et aux exports
 * PNG/PDF ; le texte est toujours dessiné par l'application, jamais par l'IA.
 */
import {
  CARD_FORMATS,
  type CardFormat,
  type CardTemplate,
  type CardTexts,
} from "@/lib/cards/templates";
import { patternUri } from "@/lib/cards/patterns";

export type CardFonts = { sans: string; display: string; script: string };

export const SATORI_FONTS: CardFonts = {
  sans: "Manrope",
  display: "Cormorant",
  script: "GreatVibes",
};
export const BROWSER_FONTS: CardFonts = {
  sans: "var(--font-sans)",
  display: "var(--font-display)",
  script: "var(--font-script)",
};

function photoRadius(
  shape: CardTemplate["photo"]["shape"],
  w: number,
  h: number,
) {
  if (shape === "circle") return { borderRadius: Math.min(w, h) / 2 };
  if (shape === "arch")
    return {
      borderTopLeftRadius: w / 2,
      borderTopRightRadius: w / 2,
      borderBottomLeftRadius: w * 0.04,
      borderBottomRightRadius: w * 0.04,
    };
  if (shape === "rounded") return { borderRadius: w * 0.07 };
  return { borderRadius: 0 };
}

function Photo({
  t,
  w,
  h,
  src,
  initials,
  fonts,
}: {
  t: CardTemplate;
  w: number;
  h: number;
  src: string | null;
  initials: string;
  fonts: CardFonts;
}) {
  const r = photoRadius(t.photo.shape, w, h);
  const inset = Math.round(w * 0.022);
  return (
    <div
      style={{
        display: "flex",
        width: w,
        height: h,
        padding: inset,
        border: `${Math.max(2, Math.round(w * 0.008))}px solid ${t.frame}`,
        ...r,
      }}
    >
      <div
        style={{
          display: "flex",
          width: w - inset * 2 - 4,
          height: h - inset * 2 - 4,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          background: `${t.frame}22`,
          ...photoRadius(t.photo.shape, w - inset * 2, h - inset * 2),
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            width={w - inset * 2}
            height={h - inset * 2}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 35%",
            }}
          />
        ) : (
          <span
            style={{
              fontFamily: fonts.script,
              fontSize: Math.min(w, h) * 0.32,
              color: t.ornament,
            }}
          >
            {initials}
          </span>
        )}
      </div>
    </div>
  );
}

function Divider({
  color,
  width,
  size,
}: {
  color: string;
  width: number;
  size: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        width,
        marginTop: size * 0.6,
        marginBottom: size * 0.3,
      }}
    >
      <div style={{ display: "flex", flex: 1, height: 2, background: color }} />
      <div
        style={{
          display: "flex",
          width: size * 0.7,
          height: size * 0.7,
          margin: `0 ${size * 0.6}px`,
          background: color,
          transform: "rotate(45deg)",
        }}
      />
      <div style={{ display: "flex", flex: 1, height: 2, background: color }} />
    </div>
  );
}

function TextBlock({
  t,
  texts,
  width,
  base,
  fonts,
  align,
}: {
  t: CardTemplate;
  texts: CardTexts;
  width: number;
  base: number;
  fonts: CardFonts;
  align: "center";
}) {
  const namesSize =
    base * (t.namesFont === "script" ? 0.118 : 0.092) * t.namesScale;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width,
        textAlign: align,
        color: t.text,
      }}
    >
      {texts.heading ? (
        <div
          style={{
            display: "flex",
            fontFamily: fonts.sans,
            fontWeight: 700,
            fontSize: base * 0.027,
            letterSpacing: base * 0.005,
            textTransform: "uppercase",
            color: t.muted,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          {texts.heading}
        </div>
      ) : null}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          fontFamily: t.namesFont === "script" ? fonts.script : fonts.display,
          fontWeight: 600,
          fontSize: namesSize,
          lineHeight: 1.1,
          marginTop: base * 0.012,
        }}
      >
        <span>{texts.one}</span>
        <span style={{ color: t.ornament, margin: `0 ${namesSize * 0.25}px` }}>
          &amp;
        </span>
        <span>{texts.two}</span>
      </div>
      <Divider color={t.ornament} width={width * 0.55} size={base * 0.018} />
      {texts.date ? (
        <div
          style={{
            display: "flex",
            fontFamily: fonts.display,
            fontWeight: 600,
            fontSize: base * 0.048,
            textAlign: "center",
          }}
        >
          {texts.date}
        </div>
      ) : null}
      {texts.time ? (
        <div
          style={{
            display: "flex",
            fontFamily: fonts.sans,
            fontWeight: 500,
            fontSize: base * 0.032,
            color: t.muted,
            marginTop: base * 0.006,
          }}
        >
          {texts.time}
        </div>
      ) : null}
      {texts.venue ? (
        <div
          style={{
            display: "flex",
            fontFamily: fonts.sans,
            fontWeight: 500,
            fontSize: base * 0.03,
            color: t.muted,
            marginTop: base * 0.004,
            textAlign: "center",
          }}
        >
          {texts.venue}
        </div>
      ) : null}
      {texts.invite ? (
        <div
          style={{
            display: "flex",
            fontFamily: fonts.display,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: base * 0.036,
            marginTop: base * 0.022,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          {texts.invite}
        </div>
      ) : null}
    </div>
  );
}

export function CardArtwork({
  template: t,
  texts,
  portrait,
  format,
  fonts,
}: {
  template: CardTemplate;
  texts: CardTexts;
  portrait: string | null;
  format: CardFormat;
  fonts: CardFonts;
}) {
  const { w, h } = CARD_FORMATS[format];
  const pattern = patternUri(t.pattern, w, h);
  const initials = `${texts.one[0] ?? ""}&${texts.two[0] ?? ""}`;
  const landscape = w > h;

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: w,
        height: h,
        backgroundImage: t.background,
        overflow: "hidden",
        fontFamily: fonts.sans,
      }}
    >
      {pattern ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pattern}
          alt=""
          width={w}
          height={h}
          style={{ position: "absolute", top: 0, left: 0, width: w, height: h }}
        />
      ) : null}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: h * 0.02,
          left: w * 0.02,
          right: w * 0.02,
          bottom: h * 0.02,
          border: `2px solid ${t.ornament}55`,
        }}
      />
      {landscape ? (
        <div
          style={{
            display: "flex",
            width: w,
            height: h,
            padding: h * 0.08,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Photo
            t={t}
            w={h * 0.84 * 0.8}
            h={h * 0.84}
            src={portrait}
            initials={initials}
            fonts={fonts}
          />
          <TextBlock
            t={t}
            texts={{ ...texts, venue: "", invite: "" }}
            width={w - h * 0.84 * 0.8 - h * 0.24}
            base={w * 0.62}
            fonts={fonts}
            align="center"
          />
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: w,
            height: h,
            padding: `${h * 0.055}px ${w * 0.08}px ${h * 0.04}px`,
          }}
        >
          <Photo
            t={t}
            w={
              t.photo.shape === "circle"
                ? Math.min(
                    w * 0.72,
                    h * t.photo.height * (h / w > 1.6 ? 0.85 : 0.78),
                  )
                : w * 0.84
            }
            h={
              t.photo.shape === "circle"
                ? Math.min(
                    w * 0.72,
                    h * t.photo.height * (h / w > 1.6 ? 0.85 : 0.78),
                  )
                : h * t.photo.height * (h / w > 1.6 ? 1 : 0.86)
            }
            src={portrait}
            initials={initials}
            fonts={fonts}
          />
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              width: w * 0.84,
            }}
          >
            <TextBlock
              t={t}
              texts={texts}
              width={w * 0.84}
              base={h / w > 1.6 ? w : w * 0.86}
              fonts={fonts}
              align="center"
            />
          </div>
        </div>
      )}
    </div>
  );
}
