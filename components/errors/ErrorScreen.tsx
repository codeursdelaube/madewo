import type { ReactNode } from "react";
import { RoseStatic } from "@/components/landing/RoseStatic";
import { Logo } from "@/components/ui/Logo";

type ErrorScreenProps = {
  /** Gros chiffre décoratif (404, 500…). */
  code?: string;
  title: string;
  text: ReactNode;
  actions: ReactNode;
  /** Référence technique à communiquer au support. */
  reference?: string;
  /** Plein écran (pages hors layout) ou dans le contenu d'un layout. */
  fullScreen?: boolean;
};

/** Écran d'erreur aux couleurs de Madéwo, partagé par toutes les pages d'erreur. */
export function ErrorScreen({
  code,
  title,
  text,
  actions,
  reference,
  fullScreen = true,
}: ErrorScreenProps) {
  return (
    <main
      className={`relative flex items-center justify-center overflow-hidden px-5 ${
        fullScreen ? "min-h-svh bg-base-200 py-12" : "py-16"
      }`}
    >
      {fullScreen ? (
        <>
          <RoseStatic className="pointer-events-none absolute -top-12 -right-14 w-48 opacity-30 blur-[2px]" />
          <RoseStatic
            className="pointer-events-none absolute -bottom-16 -left-16 w-56 opacity-25 blur-[3px]"
            leaves={false}
          />
        </>
      ) : null}
      <div className="relative w-full max-w-md text-center">
        <Logo className="mx-auto size-14" />
        {code ? (
          <p
            className="font-display mt-6 text-7xl leading-none font-semibold text-primary/15 md:text-8xl"
            aria-hidden="true"
          >
            {code}
          </p>
        ) : null}
        <h1
          className={`font-display text-3xl leading-tight font-semibold text-primary md:text-4xl ${code ? "-mt-3" : "mt-6"}`}
        >
          {title}
        </h1>
        <div className="gold-rule mx-auto mt-4 w-32" aria-hidden="true">
          <span className="text-xs">◆</span>
        </div>
        <div className="mt-4 text-base leading-relaxed text-base-content/80">
          {text}
        </div>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {actions}
        </div>
        {reference ? (
          <p className="mt-8 text-xs text-base-content/70">
            Référence : <span className="font-mono">{reference}</span>
          </p>
        ) : null}
      </div>
    </main>
  );
}

export const primaryBtn = "btn btn-secondary rounded-full px-7";
export const outlineBtn =
  "btn btn-outline btn-primary rounded-full px-7 hover:text-primary-content";
