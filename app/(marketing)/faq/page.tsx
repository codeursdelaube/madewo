import type { Metadata } from "next";
import { Faq, FinalCta } from "@/components/landing/Sections";
import { getDictionary } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description:
    "WhatsApp, sécurité des QR codes, scanner hors ligne, confidentialité des photos, cagnotte, remboursement.",
};

export default function FaqPage() {
  const t = getDictionary();
  return (
    <div className="pt-16">
      <Faq t={t.faq} headingLevel={1} />
      <FinalCta t={t.finalCta} />
    </div>
  );
}
