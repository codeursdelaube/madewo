import {
  InvitationCardPreview,
  type CardStyleKey,
} from "@/components/card/InvitationCardPreview";
import type { Dictionary } from "@/lib/i18n";

/* Dimensions partagées entre l'aperçu statique et la carte interactive (aucun décalage). */
export const TEMPLATE_KEYS: CardStyleKey[] = [
  "dot",
  "mairie",
  "eglise",
  "reception",
];
export const STAGE_CLASS = "relative w-[min(72vw,300px)]";
export const TABS_ROW_CLASS =
  "mt-14 flex h-8 flex-nowrap justify-center gap-1.5";
export const TAB_CLASS = "btn btn-sm h-8 min-h-8 rounded-full px-3";
export const HINT_ROW_CLASS =
  "mt-4 flex min-h-5 flex-wrap items-center justify-center gap-x-3 text-center text-sm text-base-content/75";

/** Aperçu statique (rendu serveur) affiché avant le chargement de la carte interactive. */
export function CardShowcaseStatic({ t }: { t: Dictionary["card"] }) {
  const tpl = t.templates.dot;
  return (
    <div className="flex flex-col items-center" aria-hidden="true">
      <div className={STAGE_CLASS}>
        <InvitationCardPreview
          styleKey="dot"
          heading={tpl.heading}
          names={t.sampleNames}
          date={tpl.date}
          time={tpl.time}
          invite={t.sampleInvite}
          photoSrc="/hero/hero-kente-mobile.webp"
          photoAlt=""
        />
      </div>
      <div className={TABS_ROW_CLASS}>
        {TEMPLATE_KEYS.map((k, i) => (
          <span
            key={k}
            className={`${TAB_CLASS} ${i === 0 ? "btn-primary" : "btn-ghost border-base-300"}`}
          >
            {t.templates[k].label}
          </span>
        ))}
      </div>
      <div className={HINT_ROW_CLASS}>
        <span>{t.hint}</span>
      </div>
    </div>
  );
}
