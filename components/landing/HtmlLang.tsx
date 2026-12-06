"use client";

import { useEffect } from "react";

/** Langue du document pour les pages d'une autre langue que le français (lecteurs d'écran). */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [lang]);
  return null;
}
