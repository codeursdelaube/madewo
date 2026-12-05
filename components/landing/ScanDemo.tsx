"use client";

import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import { SCAN_START, SCAN_TOTAL } from "./scan-constants";
import { ScanPhone } from "./ScanPhone";

type Phase = "scanning" | "admitted";

/**
 * Démonstration du scan : la ligne de visée balaie le QR, puis un halo vert s'étend,
 * « Admis » s'affiche et le compteur passe de 186 à 187 / 250. Boucle tant que la section
 * est visible. Le QR est un SVG fourni par le serveur (jeton de démonstration).
 */
export function ScanDemo({
  t,
  qrSvg,
}: {
  t: Dictionary["dayJ"];
  qrSvg: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("scanning");
  const [count, setCount] = useState(SCAN_START);

  useEffect(() => {
    if (!inView) return;
    let timer: ReturnType<typeof setTimeout>;
    const scanning = () => {
      setPhase("scanning");
      setCount(SCAN_START);
      timer = setTimeout(admitted, 2200);
    };
    const admitted = () => {
      setPhase("admitted");
      setCount(SCAN_START + 1);
      // Animations réduites : on montre le résultat une fois, sans boucler.
      if (!reduce) timer = setTimeout(scanning, 2800);
    };
    if (reduce) admitted();
    else scanning();
    return () => clearTimeout(timer);
  }, [inView, reduce]);

  const scanLine = reduce ? null : (
    // Le conteneur fait la hauteur de la zone balayée : y en % = sa propre hauteur.
    <m.div
      className="absolute inset-x-[8%] top-[10%] h-[80%]"
      animate={
        phase === "scanning"
          ? { y: ["0%", "100%", "0%"], opacity: 1 }
          : { opacity: 0 }
      }
      transition={
        phase === "scanning"
          ? { duration: 2, ease: "easeInOut", repeat: Infinity }
          : { duration: 0.2 }
      }
      aria-hidden="true"
    >
      <div className="h-0.5 rounded-full bg-secondary shadow-[0_0_12px_2px_rgba(200,16,46,0.7)]" />
    </m.div>
  );

  const overlay = (
    <AnimatePresence>
      {phase === "admitted" && (
        <m.div
          key="ok"
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Halo vert */}
          <m.div
            className="absolute size-40 rounded-full bg-success"
            initial={{ scale: 0.2 }}
            animate={{ scale: 6 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          />
          <m.div
            className="absolute size-40 rounded-full border-4 border-white/60"
            initial={{ scale: 0.6, opacity: 1 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }}
            aria-hidden="true"
          />
          <m.div
            className="relative flex flex-col items-center px-4 text-center text-success-content"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.4 }}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12.5 10 17 19 7" />
            </svg>
            <p className="font-display mt-2 text-3xl font-bold uppercase">
              {t.admitted}
            </p>
            <p className="mt-2 text-base font-semibold">{t.guestName}</p>
            <p className="text-sm opacity-90">{t.guestDetail}</p>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={ref} className="flex flex-col items-center">
      <ScanPhone
        qrSvg={qrSvg}
        scanningLabel={t.scanning}
        scanLine={scanLine}
        overlay={overlay}
      />

      {/* Compteur d'arrivées */}
      <div className="mt-8 flex items-baseline gap-2">
        <span className="font-display text-5xl font-bold text-primary tabular-nums">
          <span className="relative inline-block min-w-[3ch] overflow-hidden text-right align-bottom">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={count}
                className="inline-block"
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                {count}
              </m.span>
            </AnimatePresence>
          </span>
          <span className="text-base-content/60"> / {SCAN_TOTAL}</span>
        </span>
        <span className="text-sm text-base-content/75">{t.counterLabel}</span>
      </div>
      <p className="mt-1 text-xs tracking-widest text-base-content/75 uppercase">
        {t.demoLabel}
      </p>
    </div>
  );
}
