"use client";

import { useEffect, useRef, useState } from "react";

type WhenVisibleProps = {
  /** Rendu statique (serveur) affiché tant que la zone n'approche pas de l'écran. Même taille que le contenu final. */
  fallback: React.ReactNode;
  /** Contenu interactif, monté seulement à l'approche de l'écran. */
  children: React.ReactNode;
  /** Marge d'anticipation avant l'entrée à l'écran. */
  rootMargin?: string;
  className?: string;
};

/**
 * Montage différé : le JavaScript et le travail d'un composant interactif lourd ne sont
 * payés que lorsque l'utilisateur s'en approche. Améliore le temps de blocage au chargement.
 * Associer à `next/dynamic` pour que le code lui-même ne soit téléchargé qu'à ce moment.
 */
export function WhenVisible({
  fallback,
  children,
  rootMargin = "300px 0px",
  className,
}: WhenVisibleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true); // eslint-disable-line react-hooks/set-state-in-effect -- navigateur ancien
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : fallback}
    </div>
  );
}
