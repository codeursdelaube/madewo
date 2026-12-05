"use client";

import {
  m,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { InvitationCardPreview } from "@/components/card/InvitationCardPreview";
import type { Dictionary } from "@/lib/i18n";

import {
  HINT_ROW_CLASS,
  TABS_ROW_CLASS,
  TAB_CLASS,
  TEMPLATE_KEYS,
} from "./card-showcase-layout";
const AUTO_ADVANCE_MS = 4500;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Carte de démonstration : sort de son enveloppe à l'arrivée à l'écran, s'incline sous
 * le doigt ou la souris (rotateX/rotateY), et fait défiler 4 modèles.
 */
export function CardShowcase({ t }: { t: Dictionary["card"] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Ouverture automatique à la première apparition.
  useEffect(() => {
    if (!inView) return;
    const id = setTimeout(() => setOpen(true), reduce ? 0 : 500);
    return () => clearTimeout(id);
  }, [inView, reduce]);

  // Défilement des modèles (en pause au survol, et si animations réduites).
  useEffect(() => {
    if (!open || paused || reduce) return;
    const id = setInterval(
      () => setActive((a) => (a + 1) % TEMPLATE_KEYS.length),
      AUTO_ADVANCE_MS,
    );
    return () => clearInterval(id);
  }, [open, paused, reduce]);

  // Inclinaison 3D
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const springCfg = { stiffness: 160, damping: 18, mass: 0.4 };
  const rotateY = useSpring(
    useTransform(px, [-0.5, 0.5], [-14, 14]),
    springCfg,
  );
  const rotateX = useSpring(
    useTransform(py, [-0.5, 0.5], [12, -12]),
    springCfg,
  );
  const glareX = useTransform(px, [-0.5, 0.5], ["-30%", "30%"]);
  const glareOpacity = useTransform(px, [-0.5, 0, 0.5], [0.35, 0.12, 0.35]);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!open || reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  }
  function resetTilt() {
    px.set(0);
    py.set(0);
    setPaused(false);
  }

  const key = TEMPLATE_KEYS[active];

  return (
    <div className="flex flex-col items-center">
      <div
        ref={stageRef}
        className="relative w-[min(72vw,300px)] touch-pan-y select-none"
        style={{ perspective: 1100 }}
        onPointerMove={onPointerMove}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
      >
        {/* Zone de la carte + enveloppe (la carte dépasse vers le haut quand elle sort) */}
        <div className="relative aspect-9/16 w-full">
          {/* Dos de l'enveloppe */}
          <m.div
            className="absolute inset-x-[-6%] bottom-[-2%] h-[52%] rounded-2xl bg-[#E9D6C4] shadow-xl"
            animate={{ opacity: open ? 0 : 1, y: open ? 40 : 0 }}
            transition={{ duration: 0.6, delay: open ? 0.9 : 0, ease: EASE }}
            aria-hidden="true"
          />

          {/* La carte — masquée sous le bas de l'enveloppe quand elle est rangée */}
          <div
            className="absolute inset-0"
            style={{ clipPath: "inset(-30% -30% -2% -30%)" }}
          >
            <m.div
              className="absolute inset-0 will-change-transform"
              style={{ rotateX, rotateY, transformPerspective: 1100 }}
              initial={false}
              animate={
                open
                  ? { y: "0%", scale: 1, opacity: 1 }
                  : { y: "38%", scale: 0.86, opacity: 1 }
              }
              transition={{ duration: 0.9, delay: open ? 0.35 : 0, ease: EASE }}
            >
              <div
                className="relative size-full"
                role="group"
                aria-roledescription="carrousel"
                aria-label={t.templatesLabel}
              >
                {TEMPLATE_KEYS.map((k, i) => {
                  const tpl = t.templates[k];
                  return (
                    <m.div
                      key={k}
                      className="absolute inset-0"
                      initial={false}
                      animate={{ opacity: i === active ? 1 : 0 }}
                      transition={{ duration: 0.7 }}
                      aria-hidden={i !== active}
                    >
                      <InvitationCardPreview
                        styleKey={k}
                        heading={tpl.heading}
                        names={t.sampleNames}
                        date={tpl.date}
                        time={tpl.time}
                        invite={t.sampleInvite}
                        photoSrc="/hero/hero-bague-mobile.webp"
                        photoAlt=""
                      />
                    </m.div>
                  );
                })}
                {/* Reflet qui suit l'inclinaison */}
                <m.div
                  className="pointer-events-none absolute inset-0 rounded-[4cqw] bg-linear-to-r from-transparent via-white to-transparent mix-blend-soft-light"
                  style={{ x: glareX, opacity: glareOpacity }}
                  aria-hidden="true"
                />
              </div>
            </m.div>
          </div>

          {/* Poche avant de l'enveloppe */}
          <m.div
            className="pointer-events-none absolute inset-x-[-6%] bottom-[-2%] h-[52%]"
            animate={{ opacity: open ? 0 : 1, y: open ? 40 : 0 }}
            transition={{ duration: 0.6, delay: open ? 0.9 : 0, ease: EASE }}
            aria-hidden="true"
          >
            <div
              className="absolute inset-0 rounded-2xl bg-[#F3E4D4] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]"
              style={{
                clipPath: "polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%)",
              }}
            />
            {/* Sceau de cire */}
            <div className="absolute top-[38%] left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-secondary shadow-md">
              <span className="font-script text-2xl text-secondary-content">
                M
              </span>
            </div>
          </m.div>

          {/* Rabat */}
          <m.div
            className="pointer-events-none absolute inset-x-[-6%] top-[48%] h-[30%] origin-top"
            initial={false}
            animate={{ rotateX: open ? 180 : 0, opacity: open ? 0 : 1 }}
            transition={{
              rotateX: { duration: 0.55, ease: EASE },
              opacity: { duration: 0.2, delay: open ? 0.45 : 0 },
            }}
            style={{ transformPerspective: 900 }}
            aria-hidden="true"
          >
            <div
              className="size-full bg-[#E4CDB8]"
              style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
            />
          </m.div>
        </div>
      </div>

      {/* Sélecteur de modèles */}
      <div
        className={TABS_ROW_CLASS}
        role="tablist"
        aria-label={t.templatesLabel}
      >
        {TEMPLATE_KEYS.map((k, i) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={i === active}
            className={`${TAB_CLASS} ${i === active ? "btn-primary" : "btn-ghost border-base-300"}`}
            onClick={() => {
              setActive(i);
              setOpen(true);
            }}
          >
            {t.templates[k].label}
          </button>
        ))}
      </div>
      <div className={HINT_ROW_CLASS}>
        <span>{t.hint}</span>
        <button
          type="button"
          className="link link-secondary"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? t.close : t.open}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {t.templates[key].label}
      </span>
    </div>
  );
}
