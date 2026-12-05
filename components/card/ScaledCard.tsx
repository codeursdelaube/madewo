"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_FORMATS, type CardFormat } from "@/lib/cards/templates";

/** Affiche un rendu en pixels (ex. 1080×1920) réduit à la largeur disponible. */
export function ScaledCard({
  format,
  children,
  className = "",
}: {
  format: CardFormat;
  children: React.ReactNode;
  className?: string;
}) {
  const { w, h } = CARD_FORMATS[format];
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div
      ref={box}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ aspectRatio: `${w} / ${h}` }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: w,
          height: h,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
