"use client";

import { useEffect, useRef } from "react";

type CounterProps = {
  to: number;
  from?: number;
  /** Durée en secondes. */
  duration?: number;
  className?: string;
  locale?: string;
};

/**
 * Compteur qui défile quand il entre à l'écran. JavaScript natif (requestAnimationFrame),
 * met à jour le texte directement, sans re-rendu React ni bibliothèque d'animation.
 * Le rendu serveur affiche déjà la valeur finale (lisible sans JS, rien ne bouge en mise en page).
 */
export function Counter({
  to,
  from = 0,
  duration = 1.6,
  className,
  locale = "fr-FR",
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const format = new Intl.NumberFormat(locale);
    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / (duration * 1000), 1);
          const eased = 1 - Math.pow(1 - p, 4); // easeOutQuart
          node.textContent = format.format(
            Math.round(from + (to - from) * eased),
          );
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [from, to, duration, locale]);

  return (
    <span ref={ref} className={className}>
      {new Intl.NumberFormat(locale).format(to)}
    </span>
  );
}
