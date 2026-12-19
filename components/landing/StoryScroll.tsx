"use client";

import {
  m,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef, useState } from "react";
import { InvitationCardPreview } from "@/components/card/InvitationCardPreview";
import type { Dictionary } from "@/lib/i18n";

const CHAPTER_STOPS = [0.06, 0.38, 0.65, 0.92] as const;

type StoryProps = {
  story: Dictionary["story"];
  card: Dictionary["card"];
  qrSvg: string;
};

/**
 * Storytelling guidé par le scroll :
 * 1. L'enveloppe scellée s'ouvre et libère la carte d'invitation.
 * 2. Les cartes personnalisées s'envolent vers les invités sur WhatsApp.
 * 3. Les confirmations (RSVP) arrivent et le plan de table se remplit.
 * 4. Le jour J, le QR code est scanné : ADMIS, même sans réseau.
 */
export function StoryScroll({ story, card, qrSvg }: StoryProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <StoryScrollStatic story={story} card={card} qrSvg={qrSvg} />;
  }

  return <StoryScrollInteractive story={story} card={card} qrSvg={qrSvg} />;
}

function StoryScrollInteractive({ story, card, qrSvg }: StoryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [arrivedCount, setArrivedCount] = useState(136);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const p = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  useMotionValueEvent(p, "change", (latest) => {
    const ch = latest < 0.25 ? 0 : latest < 0.54 ? 1 : latest < 0.77 ? 2 : 3;
    setActiveChapter((prev) => (prev === ch ? prev : ch));

    // Compteur RSVP animé pendant le chapitre 3
    const rsvpRatio = Math.max(0, Math.min(1, (latest - 0.54) / 0.18));
    const nextConfirmed = Math.round(rsvpRatio * story.confirmedTarget);
    setConfirmedCount((prev) =>
      prev === nextConfirmed ? prev : nextConfirmed,
    );

    // Compteur d'arrivées pendant le chapitre 4
    const nextArrived = latest >= 0.9 ? 137 : 136;
    setArrivedCount((prev) => (prev === nextArrived ? prev : nextArrived));
  });

  function jumpToChapter(index: number) {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: top + scrollable * CHAPTER_STOPS[index],
      behavior: "smooth",
    });
  }

  // --- Chapitre 1 : L'enveloppe s'ouvre (0.00 → 0.28) ---
  const sealScale = useTransform(p, [0, 0.06, 0.11], [1, 1.15, 0.4]);
  const sealOpacity = useTransform(p, [0.05, 0.11], [1, 0]);
  const flapRotateX = useTransform(p, [0.02, 0.14], [0, 180]);
  const flapOpacity = useTransform(p, [0.12, 0.18], [1, 0]);
  const cardLiftY = useTransform(p, [0.05, 0.21], ["40%", "0%"]);
  const cardLiftScale = useTransform(
    p,
    [0.05, 0.21, 0.28, 0.38],
    [0.82, 1, 0.96, 0.72],
  );
  const cardHeroOpacity = useTransform(p, [0, 0.28, 0.38], [1, 1, 0.14]);
  const envelopeY = useTransform(p, [0.18, 0.29], [0, 72]);
  const envelopeOpacity = useTransform(p, [0.18, 0.28], [1, 0]);
  const envClipPath = useTransform(p, (v) =>
    v < 0.2 ? "inset(-40% -40% -2% -40%)" : "inset(-40% -40% -40% -40%)",
  );

  // --- Chapitre 2 : Cartes envoyées sur WhatsApp (0.25 → 0.56) ---
  const flightOpacity = useTransform(p, [0.26, 0.34, 0.49, 0.56], [0, 1, 1, 0]);
  const arcLength = useTransform(p, [0.26, 0.44], [0, 1]);

  const fan0X = useTransform(p, [0.26, 0.38, 0.52], [-18, -110, 0]);
  const fan0Y = useTransform(p, [0.26, 0.38, 0.52], [20, -96, 0]);
  const fan0R = useTransform(p, [0.26, 0.38, 0.52], [0, -8, 0]);
  const fan0S = useTransform(p, [0.26, 0.34], [0.55, 1]);

  const fan1X = useTransform(p, [0.28, 0.4, 0.52], [18, 108, 0]);
  const fan1Y = useTransform(p, [0.28, 0.4, 0.52], [24, -46, 0]);
  const fan1R = useTransform(p, [0.28, 0.4, 0.52], [0, 7, 0]);
  const fan1S = useTransform(p, [0.28, 0.36], [0.55, 1]);

  const fan2X = useTransform(p, [0.3, 0.42, 0.52], [-16, -98, 0]);
  const fan2Y = useTransform(p, [0.3, 0.42, 0.52], [30, 56, 0]);
  const fan2R = useTransform(p, [0.3, 0.42, 0.52], [0, -5, 0]);
  const fan2S = useTransform(p, [0.3, 0.38], [0.55, 1]);

  const fan3X = useTransform(p, [0.32, 0.44, 0.52], [16, 100, 0]);
  const fan3Y = useTransform(p, [0.32, 0.44, 0.52], [36, 112, 0]);
  const fan3R = useTransform(p, [0.32, 0.44, 0.52], [0, 6, 0]);
  const fan3S = useTransform(p, [0.32, 0.4], [0.55, 1]);

  const fanTransforms = [
    { x: fan0X, y: fan0Y, rotate: fan0R, scale: fan0S },
    { x: fan1X, y: fan1Y, rotate: fan1R, scale: fan1S },
    { x: fan2X, y: fan2Y, rotate: fan2R, scale: fan2S },
    { x: fan3X, y: fan3Y, rotate: fan3R, scale: fan3S },
  ];

  const replyBubbleOpacity = useTransform(
    p,
    [0.37, 0.43, 0.5, 0.55],
    [0, 1, 1, 0],
  );
  const replyBubbleY = useTransform(p, [0.37, 0.44], [18, 0]);

  // --- Chapitre 3 : Réponses RSVP & plan de table (0.52 → 0.78) ---
  const rsvpOpacity = useTransform(p, [0.52, 0.59, 0.72, 0.78], [0, 1, 1, 0]);
  const rsvpY = useTransform(p, [0.52, 0.6, 0.72, 0.78], [34, 0, 0, -28]);
  const rsvpScale = useTransform(p, [0.52, 0.6, 0.72, 0.78], [0.92, 1, 1, 0.94]);
  const rsvpBarScale = useTransform(p, [0.55, 0.72], [0.08, 0.82]);

  // --- Chapitre 4 : Le jour J, QR & Scan (0.75 → 1.00) ---
  const phoneOpacity = useTransform(p, [0.75, 0.82], [0, 1]);
  const phoneY = useTransform(p, [0.75, 0.84], [48, 0]);
  const phoneScale = useTransform(p, [0.75, 0.84], [0.9, 1]);
  const scanLineY = useTransform(p, [0.81, 0.89], ["8%", "90%"]);
  const scanLineOpacity = useTransform(
    p,
    [0.8, 0.82, 0.88, 0.91],
    [0, 1, 1, 0],
  );
  const admittedOpacity = useTransform(p, [0.88, 0.93], [0, 1]);
  const admittedScale = useTransform(p, [0.88, 0.94], [0.92, 1]);
  const haloOpacity = useTransform(p, [0.88, 0.95], [0, 0.65]);

  // Barre de progression globale du récit
  const railScale = useTransform(p, [0, 1], [0, 1]);
  const tpl = card.templates.dot;

  return (
    <section
      id="histoire"
      ref={trackRef}
      aria-label={story.ariaLabel}
      className="relative h-[440svh] bg-linear-to-b from-base-100 via-base-200 to-base-100"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden">
        {/* Barre de progression très fine en haut */}
        <div
          className="h-0.5 w-full bg-accent/20"
          aria-hidden="true"
        >
          <m.div
            className="h-full origin-left bg-linear-to-r from-primary via-accent to-secondary"
            style={{ scaleX: railScale }}
          />
        </div>

        {/* Halos décoratifs discrets */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-accent/12 blur-3xl md:size-96"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-primary/10 blur-3xl md:size-96"
          aria-hidden="true"
        />

        {/* Contenu principal : 2 colonnes sur ordinateur, empilé sur mobile */}
        <div className="mx-auto grid w-full max-w-6xl flex-1 grid-rows-[auto_1fr_auto] items-center gap-4 px-5 pt-20 pb-5 md:grid-cols-12 md:grid-rows-1 md:gap-10 md:px-8 md:pt-24 md:pb-8">
          {/* Colonne gauche : texte narratif du chapitre actif */}
          <div className="relative z-20 md:col-span-5">
            <div className="relative min-h-[120px] md:min-h-[210px]">
              {story.chapters.map((ch, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <div
                    key={ch.id}
                    className={`transition-all duration-500 ${
                      isActive
                        ? "relative translate-y-0 opacity-100"
                        : "pointer-events-none absolute inset-0 translate-y-3 opacity-0"
                    }`}
                    aria-hidden={!isActive}
                  >
                    <p className="eyebrow">{ch.eyebrow}</p>
                    <h2 className="font-display mt-2 text-3xl leading-[1.08] font-semibold text-primary sm:text-4xl md:text-5xl">
                      {ch.title}
                    </h2>
                    <div
                      className="gold-rule mt-3 hidden w-32 md:flex"
                      aria-hidden="true"
                    >
                      <span className="text-[10px]">◆</span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-base-content/80 sm:text-base md:mt-4 md:text-lg">
                      {ch.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Navigation des chapitres (desktop) */}
            <nav
              aria-label={story.progressLabel}
              className="mt-8 hidden flex-col gap-2.5 md:flex"
            >
              {story.chapters.map((ch, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={`group flex items-center gap-3 text-left text-sm transition-colors ${
                      isActive
                        ? "font-semibold text-primary"
                        : "text-base-content/55 hover:text-primary"
                    }`}
                    aria-current={isActive ? "step" : undefined}
                  >
                    <span
                      className={`h-px transition-all duration-300 ${
                        isActive
                          ? "w-10 bg-secondary"
                          : "w-4 bg-accent/60 group-hover:w-7"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-display text-base">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Colonne droite : la scène interactive pilotée par le scroll */}
          <div className="relative flex size-full min-h-[360px] items-center justify-center md:col-span-7 md:min-h-[520px]">
            {/* ===== SCENE 1 : L'ENVELOPPE QUI S'OUVRE ===== */}
            <m.div
              className="absolute flex w-[min(62vw,270px)] items-center justify-center md:w-[290px]"
              style={{
                perspective: 1200,
                opacity: cardHeroOpacity,
              }}
            >
              <div className="relative aspect-9/16 w-full">
                {/* Dos de l'enveloppe */}
                <m.div
                  className="absolute inset-x-[-8%] bottom-[-2%] h-[54%] rounded-2xl border border-[#DFC6AE] bg-[#EBD8C6] shadow-2xl shadow-primary/15"
                  style={{ y: envelopeY, opacity: envelopeOpacity }}
                  aria-hidden="true"
                />

                {/* La carte réelle qui sort de l'enveloppe */}
                <m.div
                  className="absolute inset-0"
                  style={{ clipPath: envClipPath }}
                >
                  <m.div
                    className="size-full will-change-transform"
                    style={{ y: cardLiftY, scale: cardLiftScale }}
                  >
                    <InvitationCardPreview
                      styleKey="dot"
                      heading={tpl.heading}
                      names={card.sampleNames}
                      date={tpl.date}
                      time={tpl.time}
                      invite={card.sampleInvite}
                      photoSrc="/hero/hero-kente-mobile.webp"
                      photoAlt=""
                    />
                  </m.div>
                </m.div>

                {/* Poche avant de l'enveloppe */}
                <m.div
                  className="pointer-events-none absolute inset-x-[-8%] bottom-[-2%] h-[54%]"
                  style={{ y: envelopeY, opacity: envelopeOpacity }}
                  aria-hidden="true"
                >
                  <div
                    className="absolute inset-0 rounded-2xl bg-linear-to-b from-[#F7EAE0] to-[#EAD3BE] shadow-[0_-6px_18px_rgba(43,26,29,0.08)]"
                    style={{
                      clipPath:
                        "polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%)",
                    }}
                  />
                  {/* Liseré doré */}
                  <div
                    className="absolute inset-0 rounded-2xl border border-accent/40"
                    style={{
                      clipPath:
                        "polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%)",
                    }}
                  />
                  {/* Sceau de cire bordeaux */}
                  <m.div
                    className="absolute top-[36%] left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full border-2 border-gold-soft/70 bg-secondary shadow-lg shadow-secondary/40"
                    style={{ scale: sealScale, opacity: sealOpacity }}
                  >
                    <span className="font-script text-3xl text-secondary-content">
                      M
                    </span>
                  </m.div>
                </m.div>

                {/* Rabat triangulaire en 3D */}
                <m.div
                  className="pointer-events-none absolute inset-x-[-8%] top-[46%] h-[32%] origin-top"
                  style={{
                    rotateX: flapRotateX,
                    opacity: flapOpacity,
                    transformPerspective: 950,
                  }}
                  aria-hidden="true"
                >
                  <div
                    className="size-full bg-linear-to-b from-[#DFC3AA] to-[#EFE0D0] shadow-md"
                    style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
                  />
                </m.div>
              </div>
            </m.div>

            {/* ===== SCENE 2 : ENVOI DES CARTES SUR WHATSAPP ===== */}
            <m.div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              style={{ opacity: flightOpacity }}
              aria-hidden="true"
            >
              {/* Trajectoires dorées */}
              <svg
                viewBox="0 0 420 340"
                className="absolute w-[min(92vw,440px)] overflow-visible"
                fill="none"
              >
                <m.path
                  d="M210 170 Q135 120 96 74"
                  stroke="#C9A45C"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  style={{ pathLength: arcLength }}
                />
                <m.path
                  d="M210 170 Q280 135 322 122"
                  stroke="#C9A45C"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  style={{ pathLength: arcLength }}
                />
                <m.path
                  d="M210 170 Q140 198 108 228"
                  stroke="#C9A45C"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  style={{ pathLength: arcLength }}
                />
                <m.path
                  d="M210 170 Q280 220 314 278"
                  stroke="#C9A45C"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  style={{ pathLength: arcLength }}
                />
              </svg>

              {/* Les 4 invitations personnalisées qui s'envolent */}
              {story.sentCards.map((guest, idx) => (
                <m.div
                  key={guest.name}
                  style={fanTransforms[idx]}
                  className="absolute w-[min(56vw,210px)] rounded-2xl border border-accent/55 bg-base-100/95 p-3 shadow-xl shadow-primary/12 backdrop-blur-sm md:w-[230px]"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/40 bg-base-200">
                      <span className="font-script text-lg text-primary">
                        A&amp;K
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-base-content">
                        {guest.name}
                      </p>
                      <p className="truncate text-[11px] text-base-content/65">
                        {guest.detail}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-base-300/80 pt-1.5 text-[11px]">
                    <span className="font-medium text-success">
                      {story.deliveryBadge} ✓✓
                    </span>
                    <span className="text-base-content/50">WhatsApp</span>
                  </div>
                </m.div>
              ))}

              {/* Bulle de réponse WhatsApp */}
              <m.div
                style={{ opacity: replyBubbleOpacity, y: replyBubbleY }}
                className="absolute -bottom-1 rounded-full border border-success/30 bg-success px-4 py-2 text-xs font-semibold text-success-content shadow-lg shadow-success/25 sm:text-sm"
              >
                « {story.sentCards[0].reply} » — {story.sentCards[0].name}
              </m.div>
            </m.div>

            {/* ===== SCENE 3 : RSVP & PLAN DE TABLE ===== */}
            <m.div
              className="pointer-events-none absolute w-[min(90vw,390px)] rounded-[1.75rem] border border-accent/50 bg-base-100/95 p-5 shadow-2xl shadow-primary/15 backdrop-blur-sm md:p-6"
              style={{ opacity: rsvpOpacity, y: rsvpY, scale: rsvpScale }}
              aria-hidden={activeChapter !== 2}
            >
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-secondary uppercase">
                    {story.seatingLabel}
                  </p>
                  <p className="font-display mt-1 text-4xl font-bold text-primary tabular-nums">
                    {confirmedCount}
                    <span className="ml-2 font-sans text-sm font-medium text-base-content/70">
                      {story.confirmedUnit}
                    </span>
                  </p>
                </div>
                <span className="badge badge-success badge-sm font-semibold">
                  RSVP Live
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-base-300">
                <m.div
                  className="h-full origin-left rounded-full bg-linear-to-r from-success to-accent"
                  style={{ scaleX: rsvpBarScale }}
                />
              </div>

              <ul className="mt-5 space-y-2.5">
                {story.sentCards.map((guest, idx) => {
                  const confirmed = idx < 3;
                  return (
                    <li
                      key={guest.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-base-300 bg-base-200/50 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-base-content">
                          {guest.name}
                        </p>
                        <p className="text-[11px] text-base-content/65">
                          {guest.detail}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="badge badge-outline border-accent/60 badge-sm text-[11px] font-medium">
                          {guest.table}
                        </span>
                        <span
                          className={`badge badge-sm text-[11px] font-semibold ${
                            confirmed ? "badge-success" : "badge-warning"
                          }`}
                        >
                          {guest.status}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </m.div>

            {/* ===== SCENE 4 : LE JOUR J, QR & SCAN ===== */}
            <m.div
              className="pointer-events-none absolute flex flex-col items-center"
              style={{ opacity: phoneOpacity, y: phoneY, scale: phoneScale }}
              aria-hidden={activeChapter !== 3}
            >
              {/* Halo émeraude à l'admission */}
              <m.div
                className="absolute -inset-6 rounded-full bg-success/25 blur-3xl"
                style={{ opacity: haloOpacity }}
                aria-hidden="true"
              />

              {/* Cadre téléphone bordeaux */}
              <div className="relative w-[min(68vw,270px)] rounded-[2.6rem] border-[9px] border-ink bg-base-100 p-4 shadow-2xl shadow-primary/25 md:w-[285px]">
                {/* Encoche */}
                <div
                  className="mx-auto mb-3 h-4 w-20 rounded-full bg-ink"
                  aria-hidden="true"
                />

                {/* Badge hors-ligne */}
                <div className="mb-3 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-primary">
                    Madéwo Scanner
                  </span>
                  <span className="badge badge-ghost badge-xs gap-1 border-accent/40 text-[10px]">
                    <span className="size-1.5 rounded-full bg-success" />
                    {story.offlineBadge}
                  </span>
                </div>

                {/* Zone QR + faisceau de scan */}
                <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl border border-base-300 bg-white p-4">
                  <div
                    className="size-full [&>svg]:size-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                  {/* Coins de visée */}
                  <span className="absolute top-2 left-2 size-5 rounded-tl-lg border-t-2 border-l-2 border-primary" />
                  <span className="absolute top-2 right-2 size-5 rounded-tr-lg border-t-2 border-r-2 border-primary" />
                  <span className="absolute bottom-2 left-2 size-5 rounded-bl-lg border-b-2 border-l-2 border-primary" />
                  <span className="absolute right-2 bottom-2 size-5 rounded-br-lg border-r-2 border-b-2 border-primary" />

                  {/* Ligne laser rouge */}
                  <m.div
                    className="absolute inset-x-2 h-0.5 bg-secondary shadow-[0_0_12px_3px_rgba(200,16,46,0.55)]"
                    style={{ top: scanLineY, opacity: scanLineOpacity }}
                  />

                  {/* Écran vert ADMIS */}
                  <m.div
                    className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-success p-4 text-center text-success-content"
                    style={{ opacity: admittedOpacity, scale: admittedScale }}
                  >
                    <span className="flex size-12 items-center justify-center rounded-full bg-white/20">
                      <svg
                        viewBox="0 0 24 24"
                        className="size-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12.5 10 17 19 7" />
                      </svg>
                    </span>
                    <p className="font-display mt-2 text-2xl font-bold tracking-wider uppercase">
                      {story.admitted}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {story.guestName}
                    </p>
                    <p className="text-xs text-success-content/90">
                      {story.guestDetail}
                    </p>
                  </m.div>
                </div>

                <p className="mt-3 text-center text-[11px] text-base-content/65">
                  {activeChapter === 3 && arrivedCount === 137
                    ? story.passLabel
                    : story.scanning}
                </p>
              </div>

              {/* Compteur jour J */}
              <div className="mt-4 rounded-full border border-accent/50 bg-base-100/95 px-4 py-1.5 text-sm shadow-md">
                <span className="font-display text-lg font-bold text-primary tabular-nums">
                  {arrivedCount}
                </span>
                <span className="text-base-content/60"> / 180 </span>
                <span className="text-xs text-base-content/75">
                  {story.arrivedLabel}
                </span>
              </div>
            </m.div>
          </div>
        </div>

        {/* Navigation mobile par points */}
        <div className="relative z-20 flex flex-col items-center gap-2 pb-5 md:hidden">
          <div className="flex items-center gap-2">
            {story.chapters.map((ch, idx) => {
              const isActive = activeChapter === idx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => jumpToChapter(idx)}
                  aria-label={ch.label}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive ? "w-8 bg-secondary" : "w-2 bg-accent/50"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Version statique accessible (fallback SSR + mode animations réduites). */
export function StoryScrollStatic({ story, card, qrSvg }: StoryProps) {
  const tpl = card.templates.dot;
  return (
    <section
      id="histoire"
      aria-label={story.ariaLabel}
      className="bg-linear-to-b from-base-100 via-base-200 to-base-100 py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl space-y-20 px-5 md:px-8">
        {/* Chapitre 1 */}
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow">{story.chapters[0].eyebrow}</p>
            <h2 className="font-display mt-2 text-4xl font-semibold text-primary">
              {story.chapters[0].title}
            </h2>
            <p className="mt-4 text-lg text-base-content/80">
              {story.chapters[0].text}
            </p>
          </div>
          <div className="mx-auto w-[min(70vw,280px)]">
            <InvitationCardPreview
              styleKey="dot"
              heading={tpl.heading}
              names={card.sampleNames}
              date={tpl.date}
              time={tpl.time}
              invite={card.sampleInvite}
              photoSrc="/hero/hero-kente-mobile.webp"
              photoAlt=""
            />
          </div>
        </div>

        {/* Chapitres 2 & 3 */}
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="order-2 grid gap-3 sm:grid-cols-2 md:order-1">
            {story.sentCards.map((guest) => (
              <div
                key={guest.name}
                className="rounded-2xl border border-accent/50 bg-base-100 p-4 shadow-sm"
              >
                <p className="font-semibold">{guest.name}</p>
                <p className="text-xs text-base-content/70">{guest.detail}</p>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-success font-medium">
                    {story.deliveryBadge} ✓✓
                  </span>
                  <span className="badge badge-outline badge-xs border-accent/60">
                    {guest.table}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="order-1 md:order-2">
            <p className="eyebrow">{story.chapters[1].eyebrow}</p>
            <h2 className="font-display mt-2 text-4xl font-semibold text-primary">
              {story.chapters[1].title}
            </h2>
            <p className="mt-4 text-lg text-base-content/80">
              {story.chapters[1].text}
            </p>
          </div>
        </div>

        {/* Chapitre 4 */}
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow">{story.chapters[3].eyebrow}</p>
            <h2 className="font-display mt-2 text-4xl font-semibold text-primary">
              {story.chapters[3].title}
            </h2>
            <p className="mt-4 text-lg text-base-content/80">
              {story.chapters[3].text}
            </p>
          </div>
          <div className="mx-auto w-[min(68vw,250px)] rounded-[2.2rem] border-8 border-ink bg-white p-5 shadow-xl">
            <div
              className="aspect-square w-full [&>svg]:size-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <p className="mt-3 text-center text-xs font-semibold text-success">
              {story.admitted} · {story.guestName}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
