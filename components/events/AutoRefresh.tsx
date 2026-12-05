"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Rafraîchit la page serveur à intervalle (attente de webhook). S'arrête après `max` essais. */
export function AutoRefresh({
  everyMs = 2500,
  max = 48,
}: {
  everyMs?: number;
  max?: number;
}) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (++n > max) return clearInterval(t);
      router.refresh();
    }, everyMs);
    return () => clearInterval(t);
  }, [router, everyMs, max]);
  return null;
}
