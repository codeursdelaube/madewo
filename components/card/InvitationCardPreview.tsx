import Image from "next/image";

/**
 * Aperçu HTML d'une carte d'invitation (format 9:16). Toutes les tailles sont en unités
 * de conteneur (cqw) : la carte reste proportionnée quelle que soit sa largeur.
 * Le rendu final exporté (PNG/PDF) se fera côté serveur à partir des templates JSON (phase 2).
 */
export type CardStyle = {
  background: string;
  text: string;
  muted: string;
  ornament: string;
  frame: string;
};

export const CARD_STYLES = {
  dot: {
    background:
      "radial-gradient(120% 80% at 50% 0%, #8E1434 0%, #5E0A20 55%, #3E0615 100%)",
    text: "#FFF7EE",
    muted: "#F1DEB0",
    ornament: "#C9A45C",
    frame: "#C9A45C",
  },
  mairie: {
    background: "linear-gradient(180deg, #FFFBF7 0%, #F7EFE6 100%)",
    text: "#2B1A1D",
    muted: "#6B4E3D",
    ornament: "#B8934A",
    frame: "#C9A45C",
  },
  eglise: {
    background:
      "radial-gradient(120% 70% at 50% 0%, #FFFFFF 0%, #FBF6EC 60%, #F2E7D3 100%)",
    text: "#3A2A1A",
    muted: "#8A6A2F",
    ornament: "#B8934A",
    frame: "#D9BD7A",
  },
  reception: {
    background:
      "radial-gradient(120% 80% at 50% 0%, #2A2624 0%, #141211 60%, #0A0909 100%)",
    text: "#F7EBD0",
    muted: "#D9BD7A",
    ornament: "#C9A45C",
    frame: "#C9A45C",
  },
} satisfies Record<string, CardStyle>;

export type CardStyleKey = keyof typeof CARD_STYLES;

type InvitationCardPreviewProps = {
  styleKey: CardStyleKey;
  heading: string;
  names: readonly [string, string] | readonly string[];
  date: string;
  time: string;
  invite: string;
  /** Sans photo : monogramme des initiales dans le cadre. */
  photoSrc?: string | null;
  photoAlt?: string;
  /** Image prioritaire (au-dessus de la ligne de flottaison). */
  preload?: boolean;
};

export function InvitationCardPreview({
  styleKey,
  heading,
  names,
  date,
  time,
  invite,
  photoSrc,
  photoAlt = "",
  preload,
}: InvitationCardPreviewProps) {
  const s = CARD_STYLES[styleKey];
  return (
    <div
      className="@container relative aspect-9/16 w-full overflow-hidden rounded-[4cqw] shadow-2xl"
      style={{ background: s.background, color: s.text }}
    >
      {/* Ornements d'angle */}
      <CornerOrnament
        color={s.ornament}
        className="absolute top-[2cqw] left-[2cqw] w-[18cqw]"
      />
      <CornerOrnament
        color={s.ornament}
        className="absolute top-[2cqw] right-[2cqw] w-[18cqw] -scale-x-100"
      />

      <div className="flex h-full flex-col items-center px-[8cqw] pt-[9cqw] pb-[7cqw] text-center">
        {/* Cadre photo, filet doré */}
        <div
          className="relative w-full flex-[1_1_58%] overflow-hidden rounded-[5cqw] p-[1cqw]"
          style={{ boxShadow: `inset 0 0 0 0.6cqw ${s.frame}` }}
        >
          <div className="relative size-full overflow-hidden rounded-[4cqw]">
            {photoSrc ? (
              <Image
                src={photoSrc}
                alt={photoAlt}
                fill
                sizes="(min-width: 768px) 320px, 70vw"
                preload={preload}
                className="object-cover object-[50%_55%]"
              />
            ) : (
              <div
                className="grid size-full place-items-center"
                style={{
                  background: `radial-gradient(circle at 50% 40%, ${s.frame}33, transparent 70%)`,
                }}
                aria-hidden="true"
              >
                <span
                  className="font-script text-[24cqw] leading-none"
                  style={{ color: s.ornament }}
                >
                  {names[0]?.[0]}
                  <span className="text-[14cqw]">&amp;</span>
                  {names[1]?.[0]}
                </span>
              </div>
            )}
          </div>
        </div>

        <p
          className="mt-[5cqw] text-[3.1cqw] font-semibold tracking-[0.18em] uppercase"
          style={{ color: s.muted }}
        >
          {heading}
        </p>
        <p className="font-script mt-[1.5cqw] text-[12.5cqw] leading-[1.05]">
          {names[0]} <span style={{ color: s.ornament }}>&amp;</span> {names[1]}
        </p>
        <div
          className="mt-[2cqw] flex w-[60%] items-center gap-[2cqw]"
          style={{ color: s.ornament }}
          aria-hidden="true"
        >
          <span
            className="h-px flex-1"
            style={{ background: "currentColor" }}
          />
          <span className="text-[3cqw]">◆</span>
          <span
            className="h-px flex-1"
            style={{ background: "currentColor" }}
          />
        </div>
        <p className="font-display mt-[2cqw] text-[5.2cqw] font-semibold">
          {date}
        </p>
        <p className="text-[3.6cqw]" style={{ color: s.muted }}>
          {time}
        </p>
        <p className="font-display mt-[3cqw] text-[3.9cqw] leading-snug italic">
          {invite}
        </p>
      </div>
    </div>
  );
}

function CornerOrnament({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4 56V20C4 11 11 4 20 4h36"
        fill="none"
        stroke={color}
        strokeWidth="1.4"
      />
      <path
        d="M10 56V24c0-8 6-14 14-14h32"
        fill="none"
        stroke={color}
        strokeWidth="0.8"
        opacity="0.7"
      />
      <circle cx="20" cy="20" r="3" fill={color} />
    </svg>
  );
}
