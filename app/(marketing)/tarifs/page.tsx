import type { Metadata } from "next";
import { Faq, Pricing } from "@/components/landing/Sections";
import { FEATURES } from "@/config/features";
import { ADDONS, POT_COMMISSION_RATE, formatXof } from "@/config/plans";
import { getDictionary } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Tarifs",
  description:
    "Un seul paiement par mariage, par mobile money. Forfaits Essentiel, Standard et Premium.",
};

export default function TarifsPage() {
  const t = getDictionary();
  return (
    <div className="pt-16">
      <Pricing t={t.pricing} headingLevel={1} />
      <section className="bg-base-100 py-16" aria-labelledby="addons-title">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <h2
            id="addons-title"
            className="font-display text-3xl font-semibold text-primary"
          >
            Options à l&apos;unité
          </h2>
          <ul className="mt-6 divide-y divide-base-300 rounded-box border border-base-300">
            {ADDONS.map((a) => (
              <li
                key={a.key}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <span>
                  {a.label}
                  {a.key === "POT_ESSENTIEL" && !FEATURES.pot
                    ? " (bientôt)"
                    : ""}
                </span>
                <span className="font-semibold whitespace-nowrap">
                  {formatXof(a.price)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-base-content/75">
            Cagnotte{FEATURES.pot ? "" : " (bientôt disponible)"} : commission
            de {Math.round(POT_COMMISSION_RATE * 100)} % sur chaque
            contribution, affichée à l&apos;invité avant qu&apos;il ne paie.
            Incluse à partir du forfait Standard, en option pour
            l&apos;Essentiel. Mise à niveau possible à tout moment : vous ne
            payez que la différence.
          </p>
        </div>
      </section>
      <Faq t={t.faq} />
    </div>
  );
}
