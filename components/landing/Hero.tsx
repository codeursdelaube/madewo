import { getImageProps } from "next/image";
import Link from "next/link";
import { InstallButton } from "@/components/pwa/InstallButton";
import type { Dictionary } from "@/lib/i18n";
import { PetalRain } from "./PetalRain";

/**
 * Hero : photo de la bague (fichiers fournis, non générés), zoom lent, voile ivoire,
 * pluie de pétales. Mobile : image en haut, texte en dessous. Ordinateur : image à droite,
 * voile en dégradé à gauche pour la lisibilité du titre.
 */
export function Hero({ t }: { t: Dictionary["hero"] }) {
  const common = { alt: t.imageAlt, sizes: "100vw", quality: 75 } as const;
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    ...common,
    src: "/hero/hero-kente.webp",
    width: 1536,
    height: 1024,
  });
  const {
    props: { srcSet: mobileSrcSet, ...imgProps },
  } = getImageProps({
    ...common,
    src: "/hero/hero-kente-mobile.webp",
    width: 768,
    height: 512,
  });

  return (
    <section
      className="relative isolate overflow-hidden bg-base-100"
      aria-labelledby="hero-title"
    >
      {/* Image */}
      {/* overflow-hidden : le zoom (Ken Burns) ne doit pas dépasser du voile ivoire */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[62svh] overflow-hidden md:inset-y-0 md:left-[36%] md:h-auto">
        <div className="ken-burns size-full">
          <picture>
            <source
              media="(min-width: 768px)"
              srcSet={desktopSrcSet}
              sizes="64vw"
            />
            <source srcSet={mobileSrcSet} sizes="100vw" />
            {/* eslint-disable-next-line jsx-a11y/alt-text -- alt fourni via imgProps */}
            <img
              {...imgProps}
              fetchPriority="high"
              loading="eager"
              decoding="async"
              className="size-full object-cover object-[50%_55%]"
            />
          </picture>
        </div>
        {/* Voile ivoire : bas sur mobile, gauche sur ordinateur */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-base-100 via-base-100/30 to-transparent md:bg-linear-to-r md:from-base-100 md:via-base-100/20 md:to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-base-100/70 to-transparent" />
      </div>

      <PetalRain className="pointer-events-none absolute inset-0 -z-0 size-full" />

      {/* Texte */}
      <div className="relative mx-auto flex min-h-svh max-w-6xl flex-col justify-end px-5 pt-[50svh] pb-12 md:justify-center md:px-8 md:pt-28 md:pb-24">
        <div className="max-w-xl">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 id="hero-title" className="mt-3 leading-none">
            <span className="font-script block text-7xl text-primary md:text-8xl lg:text-9xl">
              {t.script}
            </span>
            <span className="font-display mt-2 block text-3xl font-semibold text-base-content md:text-5xl">
              <span className="text-accent" aria-hidden="true">
                —{" "}
              </span>
              {t.title}
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-base-content/85 md:text-xl">
            {t.subtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/evenements/nouveau"
              prefetch={false}
              className="btn btn-secondary btn-lg rounded-full px-8 shadow-lg shadow-secondary/25"
            >
              {t.cta}
            </Link>
            <InstallButton
              className="btn btn-outline btn-primary btn-lg rounded-full bg-base-100/70 hover:bg-primary hover:text-primary-content"
              label={t.install}
            />
          </div>
          <p className="mt-6 max-w-md text-sm text-base-content/70">
            {t.payments}
          </p>
        </div>

        {/* Invitation discrète au scroll */}
        <a
          href="#histoire"
          className="group absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-xs font-medium tracking-[0.16em] text-primary/80 uppercase transition-colors hover:text-secondary md:flex"
        >
          <span>{t.scrollHint}</span>
          <svg
            viewBox="0 0 24 24"
            className="size-4 animate-bounce"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 5v14m0 0-5-5m5 5 5-5" />
          </svg>
        </a>
      </div>
    </section>
  );
}
